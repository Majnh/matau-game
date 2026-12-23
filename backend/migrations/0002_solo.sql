CREATE TABLE solo_users (
 id TEXT PRIMARY KEY NOT NULL,
 username TEXT NOT NULL COLLATE NOCASE UNIQUE,
 email TEXT NOT NULL COLLATE NOCASE UNIQUE,
 password_hash TEXT NOT NULL,
 role TEXT NOT NULL DEFAULT 'PLAYER' CHECK(role IN ('ADMIN','PLAYER')),
 status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','BANNED')),
 version INTEGER NOT NULL DEFAULT 1,
 created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX solo_one_admin ON solo_users(role) WHERE role='ADMIN';
CREATE TABLE solo_access_requests (
 id TEXT PRIMARY KEY NOT NULL, username TEXT NOT NULL COLLATE NOCASE, email TEXT NOT NULL COLLATE NOCASE,
 note TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','APPROVED','REJECTED')),
 decision_token_hash TEXT, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX solo_pending ON solo_access_requests(username,email) WHERE status='PENDING';
CREATE INDEX solo_queue ON solo_access_requests(status,expires_at);
CREATE TABLE solo_profiles (
 user_id TEXT PRIMARY KEY NOT NULL REFERENCES solo_users(id) ON DELETE CASCADE,
 data TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(data))
);
CREATE TABLE solo_saves (
 user_id TEXT PRIMARY KEY NOT NULL REFERENCES solo_users(id) ON DELETE CASCADE,
 revision INTEGER NOT NULL DEFAULT 0,
 data TEXT CHECK(json_valid(data) OR data IS NULL), updated_at INTEGER NOT NULL DEFAULT 0
);
CREATE TRIGGER solo_init AFTER INSERT ON solo_users BEGIN
 INSERT INTO solo_profiles(user_id) VALUES(NEW.id);
 INSERT INTO solo_saves(user_id) VALUES(NEW.id);
 UPDATE solo_access_requests SET status=CASE WHEN id=NEW.id THEN 'APPROVED' ELSE 'REJECTED' END,
 decision_token_hash=NULL WHERE status='PENDING' AND (username=NEW.username OR email=NEW.email);
END;
CREATE TABLE solo_attempts(id TEXT PRIMARY KEY NOT NULL, bucket TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE INDEX solo_recent ON solo_attempts(bucket,ts);
CREATE INDEX solo_expiry ON solo_attempts(ts);
