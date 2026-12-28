CREATE TABLE solo_alternate_saves (
 user_id TEXT PRIMARY KEY NOT NULL REFERENCES solo_users(id) ON DELETE CASCADE,
 profile TEXT NOT NULL CHECK(json_valid(profile)),
 run TEXT CHECK(json_valid(run) OR run IS NULL)
);
