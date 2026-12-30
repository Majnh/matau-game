CREATE TABLE solo_sessions (jti TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES solo_users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE INDEX solo_session_expiry ON solo_sessions(expires_at);
