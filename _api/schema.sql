CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  version TEXT NOT NULL,
  data TEXT NOT NULL,
  image BLOB, mime TEXT
);
CREATE TABLE IF NOT EXISTS owner (id INTEGER PRIMARY KEY CHECK(id=1), invite TEXT, login TEXT, salt TEXT, verifier TEXT);
CREATE TABLE IF NOT EXISTS access (hash TEXT PRIMARY KEY, id TEXT UNIQUE, kind TEXT, label TEXT, expires INTEGER);
CREATE TABLE IF NOT EXISTS attempts (ip TEXT PRIMARY KEY, until INTEGER, total INTEGER);
CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game TEXT NOT NULL CHECK(game IN ('run','stars','clouds')),
  nickname TEXT NOT NULL,
  score INTEGER NOT NULL CHECK(score >= 0),
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS scores_rank ON scores(game, score DESC, created_at ASC, id ASC);
CREATE TABLE IF NOT EXISTS score_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  total INTEGER NOT NULL
);
