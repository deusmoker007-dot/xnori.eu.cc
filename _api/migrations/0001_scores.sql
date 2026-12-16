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
