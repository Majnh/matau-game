CREATE TABLE matches (
  match_id TEXT PRIMARY KEY NOT NULL,
  room_code TEXT NOT NULL,
  game_slug TEXT NOT NULL,
  finished_at INTEGER NOT NULL,
  report TEXT NOT NULL CONSTRAINT matches_report_json CHECK(json_valid(report))
);
CREATE INDEX matches_room_time ON matches(room_code, finished_at);