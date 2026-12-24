CREATE TABLE solo_password_resets (
 token_hash TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL REFERENCES solo_users(id) ON DELETE CASCADE,
 user_version INTEGER NOT NULL,
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL
);
CREATE INDEX solo_password_reset_user ON solo_password_resets(user_id, user_version, created_at);
CREATE INDEX solo_password_reset_expiry ON solo_password_resets(expires_at);
