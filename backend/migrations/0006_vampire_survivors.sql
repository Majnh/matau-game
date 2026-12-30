-- Vampire Survivors Cloud Save & Master Backup (Isolated from Balatro solo_saves)
-- Linked cleanly to shared solo_users(id) from 0002_solo.sql & 0005_solo_owner.sql

CREATE TABLE IF NOT EXISTS vs_profiles (
  user_id TEXT PRIMARY KEY REFERENCES solo_users(id) ON DELETE CASCADE,
  data TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS vs_alternate_saves (
  user_id TEXT PRIMARY KEY REFERENCES solo_users(id) ON DELETE CASCADE,
  profile TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
