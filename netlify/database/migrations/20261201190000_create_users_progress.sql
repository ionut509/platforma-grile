CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username_lower TEXT NOT NULL UNIQUE,
  username_display TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_progress (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_key TEXT NOT NULL,
  mastered_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  wrong_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  studied_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  best_pct INTEGER,
  sessions_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, subject_key)
);

CREATE TABLE IF NOT EXISTS quiz_runs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_key TEXT NOT NULL,
  mode TEXT NOT NULL,
  label TEXT NOT NULL,
  score_correct INTEGER NOT NULL,
  score_total INTEGER NOT NULL,
  grade NUMERIC(4,2) NOT NULL,
  duration_sec INTEGER NOT NULL DEFAULT 0,
  time_limit_sec INTEGER,
  timed_out BOOLEAN NOT NULL DEFAULT FALSE,
  category_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_runs_user_created ON quiz_runs (user_id, created_at DESC);
