import { sql } from "drizzle-orm";
import { check, index, sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { drizzle } from "drizzle-orm/d1";
import type { SettlementReport } from "../contracts";

export const matches = sqliteTable("matches", {
  matchId: text("match_id").primaryKey(),
  roomCode: text("room_code").notNull(),
  gameSlug: text("game_slug").notNull(),
  finishedAt: integer("finished_at").notNull(),
  report: text("report", { mode: "json" }).$type<SettlementReport>().notNull(),
}, table => [
  index("matches_room_time").on(table.roomCode, table.finishedAt),
  check("matches_report_json", sql`json_valid(${table.report})`)
]);

export async function archive(db: D1Database, roomCode: string, report: SettlementReport) {
  await drizzle(db).insert(matches).values({ roomCode, matchId: report.matchId,
    gameSlug: report.gameSlug, finishedAt: report.finishedAtEpochMs, report }).onConflictDoNothing();
}