import hashlib, hmac, os, secrets, time
from collections import defaultdict
from fastapi import Cookie, HTTPException, Response
from db import db
COOKIE, TTL = "aq_session", 30 * 86400
_attempts = defaultdict(list)

def hash_pw(pw: str, salt: bytes | None = None):
    salt = salt or os.urandom(16)
    return hashlib.scrypt(pw.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32), salt
def check_pw(pw, h, salt) -> bool:
    return hmac.compare_digest(hash_pw(pw, salt)[0], h)
def throttle(key: str, limit: int = 8, window: int = 600):
    now = time.time(); _attempts[key] = [t for t in _attempts[key] if now - t < window]
    if len(_attempts[key]) >= limit:
        raise HTTPException(429, "Too many attempts. Try again in a few minutes.")
    _attempts[key].append(now)
def start_session(resp: Response, user_id: int):
    t = secrets.token_urlsafe(32)
    with db() as c: c.execute("INSERT INTO sessions VALUES(?,?,?)", (t, user_id, time.time() + TTL))
    resp.set_cookie(COOKIE, t, max_age=TTL, httponly=True, samesite="lax",
                    secure=os.getenv("COOKIE_SECURE") == "1")
def end_session(token: str | None):
    if token:
        with db() as c: c.execute("DELETE FROM sessions WHERE token=?", (token,))
def current_user(aq_session: str | None = Cookie(default=None)) -> dict:
    if not aq_session: raise HTTPException(401, "Please sign in")
    with db() as c:
        row = c.execute("SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id "
                        "WHERE s.token=? AND s.expires>?", (aq_session, time.time())).fetchone()
    if not row: raise HTTPException(401, "Session expired. Please sign in again")
    return dict(row)
def require_admin(u: dict):
    if u["role"] != "admin": raise HTTPException(403, "Only the household admin can do this")