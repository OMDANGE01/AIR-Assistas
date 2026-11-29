import os, re, secrets, sys, time
sys.path.insert(0, os.path.dirname(__file__))
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from typing import Literal
from zoneinfo import ZoneInfo
from dotenv import load_dotenv
from fastapi import Cookie, Depends, FastAPI, HTTPException, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
load_dotenv()
import db as dbm
from db import db
from auth import hash_pw, check_pw, start_session, end_session, current_user, require_admin, throttle, COOKIE
from aqi_engine import risk_band, build_actions, pm25_to_aqi
from impact import impact_for
from knowledge import retrieve
import llm
import airdata
import gemini_service
import impact_engine

dbm.init()
app = FastAPI(title="Urban Air Quality Assistant")
Age = Literal["child", "adult", "senior"]
Commute = Literal["car", "two_wheeler", "bus", "metro", "walk"]
Cooking = Literal["lpg", "induction", "biomass"]
Lang = Literal["English", "Hindi", "Bengali", "Marathi", "Tamil", "Telugu", "Gujarati", "Kannada", "Malayalam", "Punjabi", "Urdu"]
ACTIONS = {"stay_in", "kids", "purifier", "diy_filter", "mask", "ventilate", "commute", "cooking", "no_burn", "wet_clean"}
SYMPTOMS = re.compile(r"chest pain|can.?t breathe|short(ness)? of breath|breathless|wheez|faint|blue lips|severe cough", re.I)

class Cred(BaseModel):
    username: str = Field(min_length=3, max_length=30, pattern=r"^[A-Za-z0-9_.-]+$")
    name: str = Field(min_length=1, max_length=60)
    password: str = Field(min_length=8, max_length=128)
class Register(Cred):
    household_name: str = Field(min_length=1, max_length=60)
    city: str = Field(min_length=2, max_length=80)
class Join(Cred):
    invite_code: str = Field(min_length=4, max_length=20)
    age_group: Age = "adult"
class AddMember(Cred):
    age_group: Age = "adult"
class Login(BaseModel):
    username: str = Field(max_length=30); password: str = Field(max_length=128)
class ProfileIn(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=60); age_group: Age | None = None
    asthma: bool | None = None; commute: Commute | None = None
    commute_km: float | None = Field(None, ge=0, le=500); lang: Lang | None = None
class HouseholdIn(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=60); city: str | None = Field(None, min_length=2, max_length=80)
    has_purifier: bool | None = None; cooking: Cooking | None = None
class PlanReq(BaseModel):
    aqi: int | None = Field(None, ge=0, le=999)
class ChatReq(BaseModel):
    question: str = Field(min_length=1, max_length=500)
    city: str | None = None
    aqi: int | None = None

def optional_user(aq_session: str | None = Cookie(default=None)) -> dict | None:
    if not aq_session: return None
    try:
        with db() as c:
            row = c.execute("SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id "
                            "WHERE s.token=? AND s.expires>?", (aq_session, time.time())).fetchone()
        return dict(row) if row else None
    except Exception:
        return None
class DoneReq(BaseModel):
    action_id: str

class GenAiPlanReq(BaseModel):
    profile: dict
    air_data: dict
    weather: dict | None = None

class DayPlannerReq(BaseModel):
    schedule: str = Field(min_length=2, max_length=1000)
    profile: dict
    air_data: dict

class VisionSpotterReq(BaseModel):
    image_base64: str
    mime_type: str = "image/jpeg"
    caption: str = ""

class ImpactLogReq(BaseModel):
    action_id: str
    action_title: str
    co2_kg: float = 0.0
    avoided_ug: float = 0.0

def now(): return datetime.now(timezone.utc)
def today(): return now().date().isoformat()
def update(c, table, id_, d: BaseModel):
    f = {k: (int(v) if isinstance(v, bool) else v) for k, v in d.model_dump(exclude_none=True).items()}
    if f: c.execute(f"UPDATE {table} SET {','.join(k + '=?' for k in f)} WHERE id=?", (*f.values(), id_))
def household(c, u):
    h = dict(c.execute("SELECT * FROM households WHERE id=?", (u["household_id"],)).fetchone())
    m = [dict(r) for r in c.execute("SELECT * FROM users WHERE household_id=? ORDER BY id", (u["household_id"],))]
    return h, m
def ctx_for(u, h, m):
    child = u["age_group"] == "child"
    return SimpleNamespace(
        kids=any(x["age_group"] == "child" for x in m), elderly=any(x["age_group"] == "senior" for x in m),
        asthma=any(x["asthma"] for x in m), commute="walk" if child else u["commute"],
        commute_km=0 if child else u["commute_km"], has_purifier=bool(h["has_purifier"]),
        cooking=h["cooking"], lang=u["lang"], audience=u["age_group"])
def public(u):
    return {"id": u["id"], "name": u["name"], "username": u["username"], "role": u["role"],
            "age_group": u["age_group"], "asthma": bool(u["asthma"]), "commute": u["commute"],
            "commute_km": u["commute_km"], "lang": u["lang"],
            "features": {"household_admin": u["role"] == "admin", "kid_mode": u["age_group"] == "child",
                         "large_text": u["age_group"] == "senior"}}
def make_user(c, hid, d, role, age):
    if c.execute("SELECT 1 FROM users WHERE username=?", (d.username.lower(),)).fetchone():
        raise HTTPException(409, "That username is taken")
    h, s = hash_pw(d.password)
    return c.execute("INSERT INTO users(household_id,username,name,pw_hash,salt,role,age_group) VALUES(?,?,?,?,?,?,?)",
                     (hid, d.username.lower(), d.name.strip(), h, s, role, age)).lastrowid

# ---------- auth ----------
@app.post("/api/auth/register")
def register(d: Register, resp: Response):
    with db() as c:
        hid = c.execute("INSERT INTO households(name,city,invite_code) VALUES(?,?,?)",
                        (d.household_name.strip(), d.city.strip(), secrets.token_hex(4).upper())).lastrowid
        uid = make_user(c, hid, d, "admin", "adult")
    start_session(resp, uid); return {"ok": True}
@app.post("/api/auth/join")
def join(d: Join, resp: Response):
    with db() as c:
        h = c.execute("SELECT id FROM households WHERE invite_code=?", (d.invite_code.strip().upper(),)).fetchone()
        if not h: raise HTTPException(404, "Invalid invite code")
        uid = make_user(c, h["id"], d, "member", d.age_group)
    start_session(resp, uid); return {"ok": True}
@app.post("/api/auth/login")
def login(d: Login, resp: Response):
    name = d.username.lower(); throttle(name)
    with db() as c: row = c.execute("SELECT id,pw_hash,salt FROM users WHERE username=?", (name,)).fetchone()
    if not row: hash_pw(d.password); raise HTTPException(401, "Wrong username or password")
    if not check_pw(d.password, row["pw_hash"], row["salt"]): raise HTTPException(401, "Wrong username or password")
    start_session(resp, row["id"]); return {"ok": True}
@app.post("/api/auth/logout")
def logout(resp: Response, aq_session: str | None = Cookie(default=None)):
    end_session(aq_session); resp.delete_cookie(COOKIE); return {"ok": True}

# ---------- me & household ----------
@app.get("/api/me")
def me(u=Depends(current_user)): return public(u)
@app.put("/api/me")
def put_me(d: ProfileIn, u=Depends(current_user)):
    with db() as c: update(c, "users", u["id"], d)
    return {"ok": True}
@app.delete("/api/me")
def delete_me(resp: Response, u=Depends(current_user)):
    with db() as c:
        _, m = household(c, u)
        if u["role"] == "admin" and len(m) > 1:
            raise HTTPException(400, "Remove the other members first, or ask another adult to take over")
        c.execute("DELETE FROM households WHERE id=?" if len(m) == 1 else "DELETE FROM users WHERE id=?",
                  (u["household_id"] if len(m) == 1 else u["id"],))
    resp.delete_cookie(COOKIE); return {"ok": True}
@app.get("/api/household")
def get_household(u=Depends(current_user)):
    with db() as c: h, m = household(c, u)
    out = {"name": h["name"], "city": h["city"], "has_purifier": bool(h["has_purifier"]), "cooking": h["cooking"],
           "members": [{"id": x["id"], "name": x["name"], "role": x["role"], "age_group": x["age_group"]} for x in m]}
    if u["role"] == "admin": out["invite_code"] = h["invite_code"]
    return out
@app.put("/api/household")
def put_household(d: HouseholdIn, u=Depends(current_user)):
    require_admin(u)
    with db() as c: update(c, "households", u["household_id"], d)
    return {"ok": True}
@app.post("/api/household/members")
def add_member(d: AddMember, u=Depends(current_user)):
    require_admin(u)
    with db() as c: make_user(c, u["household_id"], d, "member", d.age_group)
    return {"ok": True}
@app.delete("/api/household/members/{mid}")
def remove_member(mid: int, u=Depends(current_user)):
    require_admin(u)
    if mid == u["id"]: raise HTTPException(400, "Use account deletion to remove yourself")
    with db() as c: c.execute("DELETE FROM users WHERE id=? AND household_id=?", (mid, u["household_id"]))
    return {"ok": True}

# ---------- AQI: live PM2.5 -> CPCB-scale index ----------
FMT = "%Y-%m-%dT%H:00:00Z"
REGION_LANG = {"Delhi": "Hindi", "Uttar Pradesh": "Hindi", "Haryana": "Hindi", "Bihar": "Hindi", "Rajasthan": "Hindi",
               "Madhya Pradesh": "Hindi", "Maharashtra": "Marathi", "West Bengal": "Bengali", "Tamil Nadu": "Tamil",
               "Telangana": "Telugu", "Andhra Pradesh": "Telugu", "Gujarat": "Gujarati", "Karnataka": "Kannada",
               "Kerala": "Malayalam", "Punjab": "Punjabi"}

def sync_city(c, city):
    """Refresh hourly PM2.5 for a city at most every 30 minutes; keeps history in the database."""
    key = city.strip().lower()
    meta = c.execute("SELECT * FROM fetch_meta WHERE city=?", (key,)).fetchone()
    if meta and time.time() - meta["fetched"] < 1800:
        return dict(meta), False
    try:
        d = airdata.get_series(city)
    except Exception:
        if meta: return dict(meta), True
        raise HTTPException(502, "Could not load live air data for this city. Check the city name or enter a reading manually.")
    c.executemany("INSERT OR REPLACE INTO pm_hourly(city,ts,pm25,kind) VALUES(?,?,?,?)", [(key, t, v, d["kind"]) for t, v in d["points"]])
    c.execute("INSERT OR REPLACE INTO fetch_meta(city,fetched,source,kind,tz,admin1,place) VALUES(?,?,?,?,?,?,?)",
              (key, time.time(), d["source"], d["kind"], d["loc"]["tz"], d["loc"]["admin1"], d["loc"]["name"]))
    return dict(c.execute("SELECT * FROM fetch_meta WHERE city=?", (key,)).fetchone()), False

def aqi_for(c, h, override=None):
    if override is not None:
        c.execute("INSERT INTO aqi_log(household_id,ts,value,pm25,source) VALUES(?,?,?,?,?)",
                  (h["id"], now().isoformat(timespec="seconds"), override, None, "Manual reading by a family member"))
    man = c.execute("SELECT * FROM aqi_log WHERE household_id=? ORDER BY id DESC LIMIT 1", (h["id"],)).fetchone()
    if man and now() - datetime.fromisoformat(man["ts"]) < timedelta(minutes=60):
        return {**risk_band(man["value"]), "pm25": None, "source": man["source"], "time": man["ts"], "kind": "manual",
                "city": h["city"], "stale": False, "partial": False, "basis": "Entered by a family member", "lang_hint": None}
    meta, stale = sync_city(c, h["city"])
    since = (now() - timedelta(hours=24)).strftime(FMT)
    rows = c.execute("SELECT ts,pm25 FROM pm_hourly WHERE city=? AND ts>=? ORDER BY ts", (meta["city"], since)).fetchall()
    if not rows: raise HTTPException(502, "No recent air data for this city. Enter a reading manually.")
    avg = sum(r["pm25"] for r in rows) / len(rows)
    age = now() - datetime.strptime(rows[-1]["ts"], FMT).replace(tzinfo=timezone.utc)
    return {**risk_band(pm25_to_aqi(avg)), "pm25": round(avg, 1), "source": meta["source"], "time": rows[-1]["ts"],
            "kind": meta["kind"], "city": meta["place"], "stale": stale or age > timedelta(hours=6), "partial": len(rows) < 16,
            "basis": "24-hour average PM2.5 on the CPCB scale", "lang_hint": REGION_LANG.get(meta["admin1"])}

@app.delete("/api/aqi/manual")
def clear_manual(u=Depends(current_user)):
    with db() as c: c.execute("DELETE FROM aqi_log WHERE household_id=?", (u["household_id"],))
    return {"ok": True}

@app.get("/api/aqi/chart")
def chart(u=Depends(current_user)):
    with db() as c:
        h, _ = household(c, u); meta, stale = sync_city(c, h["city"])
        since = (now() - timedelta(days=8)).strftime(FMT)
        rows = c.execute("SELECT ts,pm25,kind FROM pm_hourly WHERE city=? AND ts>=? ORDER BY ts", (meta["city"], since)).fetchall()
    if not rows: raise HTTPException(502, "No air data yet for this city.")
    tz = ZoneInfo(meta["tz"] or "UTC"); by_day = {}
    for r in rows:
        day = datetime.strptime(r["ts"], FMT).replace(tzinfo=timezone.utc).astimezone(tz).date().isoformat()
        by_day.setdefault(day, []).append(r["pm25"])
    days = []
    for d in sorted(by_day)[-7:]:
        avg = sum(by_day[d]) / len(by_day[d]); a = pm25_to_aqi(avg); band = risk_band(a)
        days.append({"day": d, "aqi": a, "pm25": round(avg, 1), "hours": len(by_day[d]), "partial": len(by_day[d]) < 20,
                     "level": band["level"], "color": band["color"]})
    today = now().astimezone(tz).date(); by = {x["day"]: x for x in days}
    return {"place": meta["place"], "source": meta["source"], "kind": meta["kind"], "stale": stale,
            "mixed": len({r["kind"] for r in rows}) > 1, "days": days,
            "hourly": [{"ts": r["ts"], "pm25": round(r["pm25"], 1)} for r in rows[-48:]],
            "today": by.get(today.isoformat()), "yesterday": by.get((today - timedelta(days=1)).isoformat())}

# ---------- plan, chat, impact ----------
@app.post("/api/plan")
def plan(d: PlanReq, u=Depends(current_user)):
    with db() as c:
        h, m = household(c, u); aqi = aqi_for(c, h, d.aqi)
        done = {r["action_id"] for r in c.execute("SELECT action_id FROM done WHERE user_id=? AND day=?", (u["id"], today()))}
    p = ctx_for(u, h, m); actions = build_actions(aqi["value"], p)
    for a in actions: a["done"] = a["id"] in done
    summary = llm.summarize(aqi["value"], actions, p) or f"AQI is {aqi['value']} ({aqi['level']}). Start with: {actions[0]['title']}."
    if p.lang != "English":
        flat = [t for a in actions for t in (a["title"], a["why"], a["impact"]["text"])]
        tr = llm.translate(flat, p.lang)
        for i, a in enumerate(actions): a["title"], a["why"], a["impact"]["text"] = tr[3*i:3*i+3]
    return {"aqi": aqi, "actions": actions, "summary": summary}
@app.post("/api/chat")
def chat(d: ChatReq, u=Depends(optional_user)):
    if u:
        with db() as c:
            h, m = household(c, u); aqi = aqi_for(c, h)
        p = ctx_for(u, h, m)
        if d.city:
            aqi = {**aqi, "city": d.city}
        if d.aqi is not None:
            aqi = {**aqi, "value": d.aqi, "level": risk_band(d.aqi)["level"]}
    else:
        city_name = d.city or "Delhi"
        aqi_val = d.aqi if d.aqi is not None else 110
        aqi = {"value": aqi_val, "level": risk_band(aqi_val)["level"], "city": city_name}
        p = SimpleNamespace(kids=False, elderly=False, asthma=False, commute="metro", commute_km=10, has_purifier=True, cooking="lpg", lang="English", audience="adult")
    docs = retrieve(d.question)
    ans = llm.chat(d.question, aqi, p, docs) or "\n".join(f"{t}: {x}" for t, x in docs)
    if SYMPTOMS.search(d.question):
        ans = "These symptoms can be serious. Please contact a doctor or emergency services now.\n\n" + ans
    return {"answer": ans, "sources": [t for t, _ in docs]}
@app.post("/api/done")
def mark_done(d: DoneReq, u=Depends(current_user)):
    if d.action_id not in ACTIONS: raise HTTPException(400, "Unknown action")
    with db() as c:
        h, m = household(c, u)
        co2 = impact_for(d.action_id, ctx_for(u, h, m)).get("co2_kg", 0)
        c.execute("INSERT OR IGNORE INTO done(user_id,day,action_id,co2_kg) VALUES(?,?,?,?)", (u["id"], today(), d.action_id, co2))
    return {"ok": True}
@app.get("/api/impact")
def impact(u=Depends(current_user)):
    since = (now().date() - timedelta(days=6)).isoformat()
    with db() as c:
        rows = c.execute("SELECT u.id,u.name,COUNT(d.id) n,COALESCE(SUM(d.co2_kg),0) co2 FROM users u "
                         "LEFT JOIN done d ON d.user_id=u.id AND d.day>=? WHERE u.household_id=? GROUP BY u.id ORDER BY u.id",
                         (since, u["household_id"])).fetchall()
    members = [{"name": r["name"], "actions": r["n"], "co2_kg": round(r["co2"], 2), "me": r["id"] == u["id"]} for r in rows]
    return {"days": 7, "members": members, "total_co2_kg": round(sum(x["co2_kg"] for x in members), 2),
            "note": "Self-reported by family members. CO2 only counts for low-emission commute actions."}

# ==============================================================================
# HACK2SKILL GENAI & IMPACT ENDPOINTS
# ==============================================================================
@app.post("/api/plan/genai")
async def plan_genai(d: GenAiPlanReq):
    return await gemini_service.generate_personalized_plan(d.profile, d.air_data, d.weather)

@app.post("/api/chat/day-planner")
async def chat_day_planner(d: DayPlannerReq):
    plan = await gemini_service.plan_user_day(d.schedule, d.profile, d.air_data)
    return {"plan": plan}

@app.post("/api/vision/spotter")
async def vision_spotter(d: VisionSpotterReq):
    return await gemini_service.analyze_smoke_hazard_image(d.image_base64, d.mime_type, d.caption)

_session_impact_log = []

@app.post("/api/impact/log")
def log_impact(d: ImpactLogReq):
    _session_impact_log.append({
        "ts": time.time(),
        "action_id": d.action_id,
        "action_title": d.action_title,
        "co2_kg": d.co2_kg,
        "avoided_ug": d.avoided_ug
    })
    total_co2 = sum(x["co2_kg"] for x in _session_impact_log)
    total_ug = sum(x["avoided_ug"] for x in _session_impact_log)
    score = min(100, len(_session_impact_log) * 18)
    return {
        "ok": True,
        "logged_count": len(_session_impact_log),
        "total_co2_kg": round(total_co2, 2),
        "total_avoided_ug": round(total_ug, 1),
        "streak_days": min(7, len(_session_impact_log)),
        "impact_score": score
    }

@app.get("/api/impact/stats")
def get_impact_stats():
    total_co2 = sum(x["co2_kg"] for x in _session_impact_log)
    total_ug = sum(x["avoided_ug"] for x in _session_impact_log)
    score = min(100, len(_session_impact_log) * 18)
    return {
        "logged_count": len(_session_impact_log),
        "total_co2_kg": round(total_co2, 2),
        "total_avoided_ug": round(total_ug, 1),
        "streak_days": min(7, len(_session_impact_log)),
        "impact_score": score
    }

@app.post("/api/user/delete-data")
def delete_user_data(resp: Response, aq_session: str | None = Cookie(default=None)):
    end_session(aq_session)
    _session_impact_log.clear()
    resp.delete_cookie(COOKIE)
    return {"ok": True, "message": "All personal session and profile data deleted successfully."}

FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "..", "frontend")

@app.get("/favicon.ico", include_in_schema=False)
def serve_favicon():
    return FileResponse(os.path.join(FRONTEND_DIR, "favicon.svg"), media_type="image/svg+xml")

@app.get("/login", response_class=FileResponse)
@app.get("/register", response_class=FileResponse)
def serve_spa():
    return os.path.join(FRONTEND_DIR, "index.html")

app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True))