-- Grow Pi Guide ratings schema (Cloudflare D1 / SQLite)
-- Apply only after creating a D1 database and binding it as DB.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS app_ratings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  app_slug TEXT NOT NULL,
  pi_uid TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT NOT NULL DEFAULT '' CHECK (length(review_text) <= 1000),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','published','rejected')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (app_slug, pi_uid)
);

CREATE INDEX IF NOT EXISTS idx_app_ratings_public
  ON app_ratings(app_slug, status, created_at DESC);

CREATE TABLE IF NOT EXISTS rating_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rating_id INTEGER NOT NULL REFERENCES app_ratings(id) ON DELETE CASCADE,
  reporter_pi_uid TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (length(reason) BETWEEN 3 AND 500),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (rating_id, reporter_pi_uid)
);
