"""Live PM2.5 sources. Station data (OpenAQ) is preferred; Open-Meteo model is the labeled fallback."""
import math, os
from datetime import datetime, timedelta, timezone
import httpx
GEO = "https://geocoding-api.open-meteo.com/v1/search"
OM = "https://air-quality-api.open-meteo.com/v1/air-quality"
OAQ = "https://api.openaq.org/v3"
FMT = "%Y-%m-%dT%H:00:00Z"

def _now(): return datetime.now(timezone.utc)
def _norm(t: str) -> str:
    return datetime.fromisoformat(t.replace("Z", "+00:00")).astimezone(timezone.utc).strftime(FMT)
def _km(a, b, c, d):
    p = math.pi / 180
    x = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))

def geocode(x, city):
    g = x.get(GEO, params={"name": city, "count": 1}).json()
    if not g.get("results"): raise ValueError("City not found")
    r = g["results"][0]
    return {"lat": r["latitude"], "lon": r["longitude"], "name": r["name"], "tz": r.get("timezone", "UTC"), "admin1": r.get("admin1") or ""}

def openaq(x, loc, days=7):
    key = os.getenv("OPENAQ_API_KEY")
    if not key: return None
    hd = {"X-API-Key": key}
    res = x.get(f"{OAQ}/locations", headers=hd, params={"coordinates": f"{loc['lat']},{loc['lon']}", "radius": 25000,
                "parameters_id": 2, "limit": 20}).json().get("results", [])
    best = None
    for L in res:
        s = next((s for s in L.get("sensors", []) if (s.get("parameter") or {}).get("name") == "pm25"), None)
        last = (L.get("datetimeLast") or {}).get("utc"); co = L.get("coordinates") or {}
        if not (s and last and co): continue
        if datetime.fromisoformat(last.replace("Z", "+00:00")) < _now() - timedelta(hours=12): continue
        d = _km(loc["lat"], loc["lon"], co["latitude"], co["longitude"])
        if not best or d < best[0]: best = (d, L, s)
    if not best: return None
    d, L, s = best; to = _now()
    rows = x.get(f"{OAQ}/sensors/{s['id']}/hours", headers=hd, params={
        "datetime_from": (to - timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "datetime_to": to.strftime("%Y-%m-%dT%H:%M:%SZ"), "limit": 1000}).json().get("results", [])
    pts = []
    for q in rows:
        v = q.get("value"); t = ((q.get("period") or {}).get("datetimeFrom") or {}).get("utc")
        if v is not None and v >= 0 and t: pts.append((_norm(t), float(v)))
    if len(pts) < 12: return None
    return {"points": pts, "kind": "station", "source": f"OpenAQ station {L['name']}, {d:.1f} km from city centre"}

def openmeteo(x, loc, days=7):
    d = x.get(OM, params={"latitude": loc["lat"], "longitude": loc["lon"], "hourly": "pm2_5", "past_days": days,
                          "forecast_days": 1, "timezone": "GMT"}).json()["hourly"]
    pts = []
    for t, v in zip(d["time"], d["pm2_5"]):
        dt = datetime.fromisoformat(t).replace(tzinfo=timezone.utc)
        if v is not None and dt <= _now(): pts.append((dt.strftime(FMT), float(v)))
    if not pts: raise ValueError("No data")
    return {"points": pts, "kind": "model", "source": f"Open-Meteo CAMS atmospheric model for {loc['name']}"}

def get_series(city):
    with httpx.Client(timeout=15) as x:
        loc = geocode(x, city)
        try: data = openaq(x, loc)
        except Exception: data = None
        return {**(data or openmeteo(x, loc)), "loc": loc}