-- Lānai coming-soon page: people who asked to be told when it launches.
CREATE TABLE IF NOT EXISTS interest_signups (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'lanai',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE (email, source)
);
