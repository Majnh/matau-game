import { bi } from "../../kit";

export const goal = bi("Hết 10 lá trước", "Shed 10 cards first");

export const samCopy = {
  unit: bi("Mức cược", "Unit"),
  callSamBadge: bi("⚡ PHA BÁO SÂM", "⚡ CALL SAM PHASE"),
  callSamExplainer: bi(
    "Báo Sâm: Bạn giành quyền đánh trước, về nhất không bị ai chặn ăn ×20 cả bàn; bị chặn chỉ 1 lần là đền ×20!",
    "Call Sam: Lead first — shed all cards unblocked to win ×20 from every seat; get blocked once and pay ×20 to all!"
  ),
  callSamBtn: bi("⚡ Báo Sâm (×20)", "⚡ Call Sam (×20)"),
  skipSamBtn: bi("Không báo", "Skip"),
  waitingSam: (name: string) =>
    bi(`Đang chờ ${name} quyết định Báo Sâm…`, `Waiting for ${name} to Call Sam or Skip…`),
  samCallerTag: bi("★ BÁO SÂM", "★ CALLED SAM"),
  passedTag: bi("Bỏ lượt", "Pass"),
  bao1Badge: bi("🚨 CÒN 1 LÁ!", "🚨 1 CARD LEFT!"),
  bao1Warning: bi(
    "🚨 Ghế sau Báo 1 — Hãy đánh lá/bộ cao nhất có thể!",
    "🚨 Next seat has 1 card — Play your highest card or combo!"
  ),
  sortRank: bi("Xếp theo Số", "Sort by Rank"),
  sortCombo: bi("Xếp theo Bộ Đôi-Sảnh", "Group Pairs & Runs"),
  clearPick: bi("Bỏ chọn", "Clear"),
  quickBeatLabel: bi("Chặt nhanh:", "Quick beat:"),
  quickLeadLabel: bi("Bộ sẵn có:", "Ready combos:"),
  leadNewTrick: bi("Ra bộ tự do — Chọn lá đơn, đôi, sám hoặc sảnh", "Free lead — Pick a single, pair, trips, or run"),
  beatTablePrompt: (label: string) =>
    bi(`Trên bàn: ${label} — Chọn bộ lớn hơn hoặc Bỏ lượt`, `On table: ${label} — Beat it or Pass`),
  finishingOnTwo: bi(
    "🚫 Cảnh báo: Đánh hết bài bằng heo (2) cuối sẽ bị THỐI/ĐỀN LÀNG!",
    "🚫 Warning: Finishing on a 2 (Heo) triggers a TABLE PENALTY (×20 each)!"
  ),
  readyToPlay: (label: string) => bi(`✔ ${label} — Đánh được!`, `✔ ${label} — Ready to play!`),
  cutTwoReady: (label: string) => bi(`🔥 ${label} — CHẶT HEO!`, `🔥 ${label} — CUTS THE 2!`),
  invalidCombo: (reason: string) => bi(`⚠ ${reason}`, `⚠ ${reason}`),
  smallerThanBoard: (boardLabel: string) =>
    bi(
      `⚠ Chưa tạo thành bộ hợp lệ / Nhỏ hơn ${boardLabel} trên bàn`,
      `⚠ Invalid combo / Smaller than ${boardLabel} on table`
    ),
  needQuadsForTwo: bi("⚠ Cần Tứ Quý để chặt Heo (2) trên bàn!", "⚠ Need Quads to cut a 2 on table!"),
  needTwoQuadsForTwo: bi(
    "⚠ Cần 2 Tứ Quý để chặt Đôi Heo (2) trên bàn!",
    "⚠ Need Two Quads to cut Paired 2s on table!"
  ),
  playBtn: bi("Đánh bài", "Play"),
  passBtn: bi("Bỏ lượt", "Pass"),
  yourTurn: bi("🟢 Tới lượt bạn", "🟢 Your turn"),
  otherTurn: (name: string) => bi(`Lượt ${name}`, `${name}’s turn`),
  cardsLeft: (n: number) => bi(`${n} lá`, `${n}c`),
  burstCutTwo: bi("🔥 CHẶT HEO! +5 CƯỢC", "🔥 CUT THE 2! +5 UNIT"),
  burstCutPairTwo: bi("🔥🔥 CHẶT ĐÔI HEO! +10 CƯỢC", "🔥🔥 CUT PAIRED 2s! +10"),
  burstInstantWin: bi("✨ ĂN TRẮNG ×20!", "✨ INSTANT WIN ×20!"),
  burstSamBlocked: bi("⚡ CHẶN SÂM THÀNH CÔNG! ĐỀN ×20", "⚡ SAM BLOCKED! PAYS ×20"),
  burstSamCalled: (name: string) => bi(`⚡ ${name} BÁO SÂM!`, `⚡ ${name} CALLED SAM!`),
  burstTwoPenalty: bi("💥 THỐI 2 · ĐỀN LÀNG ×20!", "💥 FINISHED ON 2 · TABLE PENALTY!"),
  tableEmpty: bi("Bàn trống · Ra bộ mới", "Open table · Lead any combo"),
  heoLabel: (count: number) => (count === 2 ? bi("Đôi Heo (2)", "Pair of 2s") : bi("Heo (2)", "Two (Heo)")),
};
