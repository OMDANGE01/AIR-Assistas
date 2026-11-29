import os, sqlite3
from contextlib import contextmanager

_default_db = "/tmp/app.db" if (os.getenv("VERCEL") or os.getenv("VERCEL_ENV")) else os.path.join(os.path.dirname(__file__), "..", "data", "app.db")
DB_PATH = os.getenv("DB_PATH") or _default_db
try:
    os.makedirs(os.path.dirname(os.path.abspath(DB_PATH)), exist_ok=True)
except OSError:
    DB_PATH = "/tmp/app.db"
SCHEMA = """
CREATE TABLE IF NOT EXISTS households(id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL, has_purifier INTEGER DEFAULT 0, cooking TEXT DEFAULT 'lpg',
  created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,
  household_id INTEGER NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL, name TEXT NOT NULL, pw_hash BLOB NOT NULL, salt BLOB NOT NULL,
  role TEXT NOT NULL DEFAULT 'member', age_group TEXT NOT NULL DEFAULT 'adult', asthma INTEGER DEFAULT 0,
  commute TEXT DEFAULT 'car', commute_km REAL DEFAULT 0, lang TEXT DEFAULT 'English',
  created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires REAL NOT NULL);
CREATE TABLE IF NOT EXISTS aqi_log(id INTEGER PRIMARY KEY,
  household_id INTEGER NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  ts TEXT NOT NULL, value INTEGER NOT NULL, pm25 REAL, source TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS done(id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL, action_id TEXT NOT NULL, co2_kg REAL DEFAULT 0, UNIQUE(user_id, day, action_id));
CREATE TABLE IF NOT EXISTS pm_hourly(city TEXT NOT NULL, ts TEXT NOT NULL, pm25 REAL NOT NULL, kind TEXT NOT NULL, PRIMARY KEY(city, ts));
CREATE TABLE IF NOT EXISTS fetch_meta(city TEXT PRIMARY KEY, fetched REAL NOT NULL, source TEXT NOT NULL, kind TEXT NOT NULL,
  tz TEXT, admin1 TEXT, place TEXT);
"""
@contextmanager
def db():
    c = sqlite3.connect(DB_PATH); c.row_factory = sqlite3.Row
    c.execute("PRAGMA foreign_keys=ON")
    try:
        yield c; c.commit()
    finally:
        c.close()
def init():
    with db() as c: c.executescript(SCHEMA)