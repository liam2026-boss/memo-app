CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY,
  by_email TEXT NOT NULL,
  at INTEGER NOT NULL,
  itype TEXT DEFAULT '',
  tooth TEXT DEFAULT '',
  memo TEXT DEFAULT '',
  quality TEXT DEFAULT '',
  cands TEXT DEFAULT '[]',
  features TEXT DEFAULT '{}',
  truth TEXT DEFAULT '',
  hit TEXT DEFAULT '',
  vby TEXT DEFAULT '',
  vat INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_cases_at ON cases(at DESC);
