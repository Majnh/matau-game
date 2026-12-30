# BỘ 7 PROMPT TRIỂN KHAI **Vampire Survivors (100% Gốc + Co-op 2–4P)** TRÊN **MaTau Game**

> ### TÀI NGUYÊN SPRINT 0 ĐÃ NẠP SẴN 100% TRONG `D:\Work\1VS_Majnh\matau-game`
> - **Bộ Skill đã cài đủ trong `.agents/skills/`:** `matau-token-saver` *(giảm 50–80% token cho Codex & Antigravity)*, `matau-vampire-survivors-spec`, `roguelike`, `game-loop`, `performance-optimization`, `physics-tuning`, `web-game-playtest`, `rea-games`, `game-feel`, `game-ui-ux`, `audio-design`, `durable-objects`, `workers-best-practices`, `matau-architecture-guard`.
> - **Bộ Đặc Tả & Số Liệu Gốc (0 đoán mò):**
>   - `docs/VAMPIRE_SURVIVORS_MASTER_PLAN.md` (Kiến trúc tổng thể & bản đồ file trong `solo-vault/`)
>   - `docs/game-briefs/vampire-survivors-GAME.md` (Phân tích chuyên sâu `rea-games`: 9 pha/tick, 10 quirks gốc, 12 Golden Cases + 3 Mutation Tests)
>   - `docs/references/vampire-survivors/VS_WIKI_TABLES.md` (Đủ bảng thông số 20 PowerUps, 18 Vũ khí Lv1–8 + Tiến hóa, 16+ Passives, 22 Tướng, 7 Màn chơi)
>   - `docs/references/vampire-survivors/canvas-vs-mit/{BALANCE.md, LICENSE}` (Tham chiếu MIT)
>   - `docs/references/vampire-survivors/01..07.jpg` (7 frame gameplay & UI từ YouTube)
> - **Tài Nguyên & Khung Code Sẵn Sàng:**
>   - `frontend/public/games/vampire-survivors/{atlas.png, atlas-map.json, preview_1_combat.jpg, preview_2_evolutions.jpg, preview_3_coop.jpg}`
>   - `backend/migrations/0006_vampire_survivors.sql` (D1 `vs_profiles` + `vs_alternate_saves`)
>   - `backend/src/contracts/vampire-survivors.ts` (đã đồng bộ sang `frontend/src/contracts/vampire-survivors.ts`)
>
> **QUY TẮC CHẠY CHUẨN PM (TIẾT KIỆM QUOTA TỐI ĐA):**
> - **Mỗi Prompt mở đúng 1 `+ New Chat` mới tinh.**
> - Hỗ trợ 2 thứ tự chạy sạch không xung đột:
>   - **Gom theo Model (khuyên dùng):** `VS-1 → VS-4 → VS-5` (GPT-6.3 Astra `High`) → `VS-2 → VS-3 → VS-6` (Gemini Neon `High`) → `VS-7` (GPT-6.3 Astra `Medium`).
>   - **Cuốn chiếu có bản chơi thử sớm:** `VS-1 → VS-2 → VS-3 → VS-4 → VS-5 → VS-6 → VS-7`.
> - Mọi Prompt đều gắn sẵn skill `matau-token-saver` (chỉ đọc lát cắt cần thiết, chạy `npm run check:fast`, không đọc lại `catalog-*.ts`, resize ảnh `<=1280px` trước khi xem).

---

## BẢNG CHỌN MODEL & MỨC THINKING

| Prompt | Phạm vi | Model | Thinking | Ghi chú |
|---|---|---|---|---|
| **VS-1** | Backend D1 Cloud Save + Pure Headless Engine 60 FPS (9 pha/tick, Pool, Spatial Grid, 8 vũ khí + 8 tiến hóa, *Mad Forest* 30p) + 12 Golden Tests & 3 Mutation Tests | **GPT-6.3 Astra** | **`High`** *(bắt buộc)* | Nền toán học & tất định `rea-games`, cần `High` để không sai 1 công thức |
| **VS-2** | Single Canvas 2D Renderer (`atlas.png`), hiệu ứng 8 vũ khí/tiến hóa, map vô tận, đèn đường/đồ sàn, HUD gốc, PC WASD/Chuột + Mobile Joystick, WebAudio SFX/BGM | **Gemini Neon** | **`High`** *(bắt buộc)* | Quyết định 60 FPS & độ "đã tay" của game |
| **VS-3** | Trọn bộ UI Flow chuẩn gốc (Main Menu, Char Select 8 tướng, Stage Select + Hyper/Hurry/Endless, PowerUp Shop 20 món + Refund 100%, Level-Up, Chest 1/3/5 Slot-Machine, Pause/Stats/Grimoire/Map, Result) + cắm vào `premiumGames.ts` | **Gemini Neon** | **`High`** *(bắt buộc)* | **Mốc M1: Chơi Solo trọn vẹn từ Sảnh Cao Cấp!** |
| **VS-4** | Mở rộng đủ **100% Base Game**: 22 Tướng, 18 Vũ khí + 18 Evolutions & 2 Unions + Infinite Corridor/Crimson Shroud, 5 Màn chính + 2 Màn bonus, 22 Arcanas (`0–XXI`), Limit Break, Collection/Bestiary/Unlocks, Master Unlock (`OWNER`) | **GPT-6.3 Astra** | **`High`** *(bắt buộc)* | Nhiều tương tác chéo giữa Arcanas/Unions/Unlocks |
| **VS-5** | Online Co-op 2–4P Backend (`VsCoopRoomServer` DO) + Netcode (Host-Authoritative 20Hz delta + Guest 60fps interpolation + `6/4/3/2` slots + XP luân phiên + Quan Tài + Friendship Amulet + Tether/Free-Cam + Host Migration) | **GPT-6.3 Astra** | **`High`** *(bắt buộc)* | Netcode & đồng bộ đa client bắt buộc dùng `High` |
| **VS-6** | Co-op Lobby UI (Mã 6 ký tự, Copy link, chọn tướng không trùng, chọn Tether/Free-Cam) + Co-op HUD (ô khóa gạch chéo, thanh máu & mũi tên đồng đội/Quan Tài, overlay lượt chọn nâng cấp đồng đội) + tối ưu Mobile Co-op | **Gemini Neon** | **`High`** *(bắt buộc)* | Trải nghiệm chơi chung PC & Mobile |
| **VS-7** | Stress-test **1.000 quái @ 60 FPS** trên Chrome thật (Desktop 1440px + Mobile 390px), test Co-op 2 tab thật, kiểm 100% `VI/EN`, kiểm Balatro & 7 game bài nguyên vẹn, `npm run check:full` PASS | **GPT-6.3 Astra** | **`Medium`** *(tiết kiệm)* | Chỉ bật **`High`** nếu gặp lỗi desync Co-op khó |

---

## PROMPT VS-1 — Backend D1 Cloud Save + Pure Headless 60 FPS Engine (`rea-games` 9 Pha & 12 Golden Cases)
- **Model:** **GPT-6.3 Astra (`High`)** · Mở **`+ New Chat`**

```text
Hãy đọc theo đúng thứ tự (áp dụng nghiêm kỷ luật tiết kiệm token trong `matau-token-saver` — batch đọc song song, chỉ đọc lát cắt cần thiết, chạy test im lặng):
1. `AGENTS.md`
2. `.agents/skills/{matau-token-saver, matau-vampire-survivors-spec, game-loop, performance-optimization, physics-tuning, roguelike, matau-architecture-guard}/SKILL.md`
3. `docs/game-briefs/vampire-survivors-GAME.md` và `docs/references/vampire-survivors/VS_WIKI_TABLES.md`
4. `backend/src/contracts/vampire-survivors.ts`, `backend/migrations/0006_vampire_survivors.sql`, và `backend/src/solo-vault/index.ts`.

RANH GIỚI KHÓA CỨNG:
- TUYỆT ĐỐI KHÔNG sửa 7 game multiplayer (`games/`), KHÔNG sửa logic Balatro (`solo-vault/engine/`, `solo_saves`), KHÔNG sửa vỏ `#08 Frosted Aurora Glass`.
- Giữ MỌI file `.ts` `<= 260 dòng` (các file `catalog-*.ts` và `*.test.ts` được miễn theo `verify-structure.mjs`).
- Giữ nguyên tên gốc `Vampire Survivors` (KHÔNG đổi tên game).

HÃY TRIỂN KHAI HOÀN CHỈNH SPRINT 1:

1. **Backend Cloud Save D1 (`backend/src/solo-vault/vampire-survivors/`):**
   - `catalog-powerups.ts` & `catalog-characters.ts`: Nạp đúng 100% bảng **20 PowerUps** (giá gốc + max rank) và **8 Tướng Đợt 1** (Antonio, Imelda, Pasqualina, Gennaro, Arca, Porta, Poe, Krochi) từ `VS_WIKI_TABLES.md` kèm hàm tính giá chuẩn:
     + `powerUpPrice(baseCost, rankBought, totalRanksBought) = Math.floor(baseCost * (1 + rankBought) * (1 + totalRanksBought / 10))`
     + `characterPrice(baseCost, ownedPurchasedCount) = Math.floor(baseCost * (1 + ownedPurchasedCount * 0.1))`.
   - `saves.ts` & `index.ts`:
     + Mount `solo.route("/vs", vsRoutes)` trong `backend/src/solo-vault/index.ts` **ngay sau middleware `session(c)`** để kế thừa 100% xác thực `OWNER/ADMIN/PLAYER`.
     + `GET /api/solo/vs/save` (tự tạo `vs_profiles` mặc định nếu chưa có — tặng Antonio miễn phí, `beginnersLuckChests: 0`), `POST /api/solo/vs/action` kiểm tra `revision` chống ghi đè, xử lý trọn vẹn `VsSaveCommand` bằng Zod (`buyPowerUp`, `refundPowerUps` trả 100% `powerUpSpentGold`, `buyCharacter`, `toggleSeal`, `updatePrefs`, `submitRun` cộng vàng/bestiary/unlocks/collection, và `masterUnlock` riêng cho `role === "OWNER"` có backup sang `vs_alternate_saves` giống Balatro!).

2. **Pure Headless Deterministic Engine (`frontend/src/solo-vault/vampire-survivors/`):**
   - **Zero DOM, Zero `Date.now()`, Zero `Math.random()`** trong toàn bộ `engine/` (để chạy thẳng trong Vitest theo `rea-games`).
   - `data/catalog-weapons.ts`, `data/catalog-passives-powerups.ts`, `data/catalog-characters.ts`, `data/catalog-stages.ts`: Nạp đủ **8 Vũ khí lõi Lv1–8 + 8 Tiến hóa** (`whip→bloody_tear`, `magic_wand→holy_wand`, `knife→thousand_edge`, `axe→death_spiral`, `cross→heaven_sword`, `king_bible→unholy_vespers`, `fire_wand→hellfire`, `garlic→soul_eater`), **16 Passives**, **20 PowerUps**, **8 Tướng Đợt 1**, và màn **`mad_forest`** đầy đủ Wave 0:00 → 30:00 + Mini-Boss (`1:00, 3:00, 5:00, 8:00, 10:00, 15:00, 20:00, 25:00`) + **Red Death (`30:00`, HP `655350 × Level`)** + 5 Floor Passives & Light Sources!
   - `engine/rng.ts`: Dual-stream seeded PRNG (`gameplayRng` có thể ghi `tape` + `cosmeticRng` tách riêng).
   - `engine/pool.ts`: Object Pool cấp phát sẵn (Enemies `1500`, Projectiles `800`, Pickups `1200`, DamageEvents `300`) — không dùng `.filter()` tạo rác mỗi tick.
   - `engine/spatial-grid.ts`: Spatial Hash Grid (`cellSize = 96px`) hỗ trợ `clear()`, `insert(id, x, y)`, `queryRect(minX, minY, maxX, maxY, outBuf)`.
   - `engine/stats.ts`: Tính đủ 16 chỉ số tổng hợp (Tướng + nội tại theo cấp + PowerUps + Passives + Stage Modifiers), khóa trần Cooldown cứng **`-90%` (`>= 0.10`)**, công thức XP chuẩn (`<20: 10L-5`, `L20: +600`, `21..39: 13L-6`, `L40: +2400`, `41+: 16L-8`).
   - `engine/weapons-core.ts` & `engine/weapons-evo.ts`: Thực thi đúng quỹ đạo & cảm giác từng vũ khí (Whip đối xứng theo `facingX` + nâng tầng theo Amount; Magic Wand ngắm quái gần nhất; Knife bắn chuỗi theo `facingAngle`; Axe parabol trọng lực; Cross boomerang giảm tốc đảo chiều; King Bible quay quanh tâm người chơi; Fire Wand bắn chùm 3 tia; Garlic aura vòng + giảm kháng knockback; và toàn bộ 8 bản Tiến Hóa!). Lên cấp vũ khí lập tức reset `cooldownTimer = 0`!
   - `engine/enemies.ts`, `engine/drops.ts`, `engine/chest.ts`: Wave director, AI đuổi bám + tách đàn qua Spatial Grid, knockback decay, Light Sources rơi `Chicken/Coin/Vacuum/Rosary(0-XP)/Orologion/Nduja`, ngọc XP **nhảy lùi 0.1s trước khi lao vào người**, **Red Gem auto-condensing khi > 250 ngọc ngoài camera**, và **Treasure Chest roll `5→3→1` theo Luck** + ưu tiên Tiến Hóa từ giây `600s` (`10:00`) + Beginner's Luck!
   - `engine/step.ts`: Thực thi chính xác **9 pha theo thứ tự** trong `docs/game-briefs/vampire-survivors-GAME.md` với `FIXED_DT = 1 / 60`.

3. **Kiểm Chứng Chuẩn `rea-games` (0-token verbose log):**
   - Viết `backend/src/solo-vault/vampire-survivors/vs-verify.test.ts` phủ đủ các Golden Cases của Sprint 1 (60s Mad Forest determinstic trace, XP walls L20/L40, PowerUp cost + 100% Refund, Cooldown cap `-90%`, Evolution chặn ở `599s` & kích hoạt ở `600s`, Penta Chest Luck roll, Red Gem condensing >250, Rosary 0-XP, Red Death tại `1800s`, và API D1 save/masterUnlock).
   - Viết `backend/src/solo-vault/vampire-survivors/vs-mutation.test.ts` chứa **3 phép phá lỗi chủ đích** (constant cooldown `0.10→0.15`, offset evo `600→601`, off-by-one XP `10L-5→10L-4`) chứng minh kiểm chứng bắt trượt chính xác.
   - Chạy `npm run sync` và `npm run check:fast` đảm bảo PASS 100%.
```

---

## PROMPT VS-2 — Single Canvas 2D 60 FPS Renderer, Hiệu Ứng Vũ Khí, Điều Khiển PC/Mobile & WebAudio SFX
- **Model:** **Gemini Neon (`High`)** · Mở **`+ New Chat`**

```text
Hãy đọc theo đúng thứ tự (tuân thủ nghiêm `matau-token-saver` — đọc mỗi ảnh mẫu ĐÚNG 1 LẦN, batch đọc song song, chỉ đọc header của `catalog-*.ts`):
1. `AGENTS.md`, `docs/game-briefs/vampire-survivors-GAME.md`
2. `.agents/skills/{matau-token-saver, matau-vampire-survivors-spec, game-feel, audio-design, performance-optimization}/SKILL.md`
3. Đọc `frontend/public/games/vampire-survivors/atlas-map.json` và xem đúng 1 lần 2 ảnh gameplay tham chiếu: `docs/references/vampire-survivors/01_main_menu_and_start.jpg` & `04_gameplay_combat_hud.jpg`.

NHIỆM VỤ SPRINT 2 (DỰNG MÀN CHƠI CANVAS 60 FPS + GAME FEEL + ÂM THANH — GIỮ MỌI FILE `<= 260 DÒNG`):

1. **Sprite Atlas Loader & Single Canvas 2D Renderer (`frontend/src/solo-vault/vampire-survivors/render/`):**
   - `atlas.ts`: Nạp `/games/vampire-survivors/atlas.png` + `/games/vampire-survivors/atlas-map.json`, bật `ctx.imageSmoothingEnabled = false` cho pixel sắc nét.
   - `canvas-renderer.ts`:
     + Vẽ nền gạch lặp vô tận mượt theo camera (`tile_mad_forest` + các biến thể tile cho 5 màn), vẽ khung tường biên cho *Inlaid Library* / *Gallo Tower*.
     + Vẽ bóng tròn dưới chân mọi thực thể, vẽ Light Sources (đuốc bập bùng), Pickups (ngọc xanh/lục/đỏ phát sáng nhẹ, gà quay, nam châm, rương vàng lấp lánh), Quái vật (lật trái/phải theo hướng di chuyển + **hit-flash trắng 0.1s** khi trúng đòn + viền hào quang cho Boss & Red Death!), Tướng (animation đi nhún nhịp pixel + thanh máu đỏ gọn ngay dưới chân giống hệt ảnh `01_main_menu_and_start.jpg`!).
     + Vẽ **mũi tên chỉ hướng ở mép màn hình** trỏ tới Rương Boss chưa nhặt, Đồ sàn & Quan Tài tướng trên map.
     + Vẽ **Floating Damage Numbers** trên Canvas (trắng cho đòn thường, vàng lớn cho Crit, xanh lá cho hồi máu) — tuyệt đối không tạo DOM node!
   - `effects-renderer.ts`: Vẽ hiệu ứng đặc trưng đã mắt cho từng vũ khí (vệt quất roi trắng cong `Whip` / đỏ rực `Bloody Tear`, tia đạn xanh phát sáng `Magic Wand / Holy Wand`, dao xoay hướng `Knife`, rìu xoay vù `Axe / Death Spiral`, thánh giá xoay `Cross`, vòng sách vàng xoay quanh người `King Bible`, cầu lửa có đuôi khói `Fire Wand / Hellfire`, vòng tròn ánh sáng nhấp nháy `Garlic / Soul Eater`, chớp trắng màn hình khi nhặt `Rosary`, màn đóng băng xanh nhạt khi nhặt `Orologion`).

2. **Điều Khiển Mượt 2 Nền Tảng (`ui/VsVirtualJoystick.tsx` & `engine/input.ts`):**
   - **PC:** Hỗ trợ đồng thời `WASD`, `Mũi tên`, và **giữ chuột trái kéo** quanh màn hình để di chuyển tự nhiên 360°; phím `Esc`/`P` để Pause.
   - **Mobile (iPhone dọc & ngang):** **Floating Virtual Joystick** tự xuất hiện tại vị trí đặt ngón tay (khóa cuộn `touch-action: none`), vòng ngoài mờ + nút giữa đi theo ngón tay mượt không giật.

3. **Hệ Thống Âm Thanh Retro Gothic (`audio/vs-audio.ts` — 100% WebAudio, 0 file mp3 nặng):**
   - **Nhạc nền Gothic Chiptune loop** (có nút chỉnh âm lượng BGM/SFX riêng trong Options, tự mở AudioContext ở lần chạm đầu).
   - **Hiệu ứng SFX gây nghiện chuẩn gốc:**
     + **Pitch-ascending Gem Chime:** Nhặt liên tiếp nhiều ngọc XP tăng dần cao độ nốt nhạc (`C5 → D5 → E5 → G5 → A5 → C6`) tạo cảm giác cực sướng tai!
     + Tiếng chém/hit tick gọn (throttle tránh rè khi trúng 50 quái cùng lúc), tiếng vỡ đuốc, tiếng lên cấp (Level-Up chime), tiếng nổ Revival, và **3 giai điệu mở Rương `1 món` / `3 món` / `5 món (Penta Fanfare)`**!

4. **HUD In-Game Chuẩn 100% Ảnh Mẫu (`ui/VsHud.tsx`):**
   - Thanh XP xanh dương dài toàn chiều ngang trên đỉnh + chữ `LV X` góc phải trên (nhấp nháy cầu vồng khi đầy).
   - Góc trái trên: Hàng `6 ô Vũ khí` + hàng `6 ô Bị động` (hiện icon + dấu chấm cấp độ bên dưới).
   - Giữa trên: Đồng hồ pixel to rõ `05:28`.
   - Góc phải trên: Bộ đếm `💀 Số quái hạ` + `🪙 Vàng`, kèm nút Pause gọn cho điện thoại.
   - Cập nhật HUD bằng state throttle `10 Hz` tách khỏi vòng lặp 60 FPS của Canvas!

5. Chạy `npm run check:fast` đảm bảo PASS 100%.
```

---

## PROMPT VS-3 — Full UI Flow Chuẩn Gốc (Menu, 8 Tướng, Stage, Shop PowerUp 20 Món, Rương 1/3/5, Pause/Grimoire) & Cắm Vào Sảnh Cao Cấp
- **Model:** **Gemini Neon (`High`)** · Mở **`+ New Chat`**

```text
Hãy đọc theo đúng thứ tự (áp dụng `matau-token-saver` — xem mỗi ảnh tham chiếu đúng 1 lần, batch đọc song song):
1. `AGENTS.md`, `docs/VAMPIRE_SURVIVORS_MASTER_PLAN.md`, `docs/references/vampire-survivors/VS_WIKI_TABLES.md`
2. `.agents/skills/{matau-token-saver, matau-vampire-survivors-spec, game-ui-ux, game-feel}/SKILL.md`
3. Đọc `frontend/src/main.tsx`, `frontend/src/solo-vault/Gate.tsx`, `frontend/src/solo-vault/premiumGames.ts`
4. Xem đúng 1 lần các frame UI tham chiếu: `docs/references/vampire-survivors/{02_powerup_shop.jpg, 03_character_and_stage_select.jpg, 05_levelup_and_evolution.jpg, 06_treasure_chest_penta.jpg}`.

NHIỆM VỤ SPRINT 3 (HOÀN THIỆN MỐC M1 PLAYABLE SOLO 100% GIỐNG BẢN GỐC & GẮN VÀO `👑 GAME CAO CẤP`):

1. **Cắm Sạch Vào Cổng `solo-vault` (CHỈ sửa đúng 3 điểm chạm mỏng):**
   - `frontend/src/main.tsx`: mở rộng regex vault route sang `/^\/(balatro|vampire-survivors|admin|solo(\/admin)?)\/?$/`.
   - `frontend/src/solo-vault/Gate.tsx`: map `/vampire-survivors` → `slug = "vampire-survivors"`.
   - `frontend/src/solo-vault/premiumGames.ts`: đăng ký entry thứ 2 `vampire-survivors` (`modes: ["solo", "coop"]`, song ngữ `VI/EN`, dùng 3 ảnh preview `/games/vampire-survivors/preview_1_combat.jpg`, `preview_2_evolutions.jpg`, `preview_3_coop.jpg`, `App: lazy(() => import("./vampire-survivors/VampireSurvivorsApp"))`, và cập nhật `premiumLink`).

2. **Đầy Đủ Màn Hình Ngoài Trận Phong Cách Gothic Pixel Chuẩn Gốc (`frontend/src/solo-vault/vampire-survivors/ui/`):**
   - `vs-theme.css` & `vs-i18n.ts`: Khung viền xanh-vàng Gothic pixel cổ điển chuẩn Vampire Survivors (tách biệt 100% với vỏ Aurora Glass ngoài sảnh!), song ngữ `VI / EN` tự nhiên, font pixel rõ dấu tiếng Việt.
   - `VsMainMenu.tsx`: Logo **Vampire Survivors** + thanh **Gold** góc phải trên + nút `OPTIONS` + nút về Sảnh MaTau (`← Sảnh Cao Cấp`) + 2 nút lớn **`▶ START (SOLO)`** & **`👥 CO-OP ONLINE (2–4P)`** *(tạm hiện huy hiệu chuẩn bị ở Sprint 5–6)* + hàng nút đáy **`POWERUP` · `COLLECTION` · `UNLOCKS` · `BESTIARY`** (+ nút `⚡ MASTER` riêng cho `session.role === "OWNER"`).
   - `VsPowerUpShop.tsx`: Lưới **đủ 20 PowerUps** đúng ảnh `02_powerup_shop.jpg` (ô vuông có các chấm bậc đã mua bên dưới, bấm vào hiện mô tả + giá tính chính xác theo công thức `BaseCost × (1 + rank) × (1 + total/10)` + nút `BUY`), nút lớn **`REFUND POWERUPS` (Hoàn 100% Vàng)** gọi thẳng `/api/solo/vs/action` lưu lên D1!
   - `VsCharSelect.tsx`: Lưới **8 Tướng Đợt 1** (ảnh pixel từ `atlas.png`, tướng chưa mở hiện bóng tối + điều kiện mở, tướng chưa mua hiện giá Vàng tăng `+10%`/tướng + nút `BUY`), khung dưới hiện vũ khí khởi đầu, nội tại theo cấp & **bảng 16 chỉ số** (đã cộng PowerUps!) → bấm `CONFIRM` sang chọn Màn.
   - `VsStageSelect.tsx`: Danh sách Màn chơi (hiện *Mad Forest* + preview các màn kế tiếp) kèm **hàng công tắc Modifiers** (`Hyper`, `Hurry 15p`, `Endless`) + nút `START` vào trận!

3. **Đầy Đủ Modal Trong Trận Chuẩn 100% Bản Gốc:**
   - `VsLevelUpModal.tsx`: Hiện 3–4 thẻ lựa chọn (gắn nhãn màu rõ **`NEW!`**, **`LV X`**, **`EVOLUTION READY`** kèm icon Passive ghép tương ứng để người mới cực dễ hiểu!), nút **`REROLL` / `SKIP` / `BANISH`** đúng số lượt còn lại từ PowerUps!
   - `VsChestModal.tsx`: **Hoạt cảnh mở Rương `1 / 3 / 5 món` chuẩn gốc** — nền tia sáng xoay, rương bật mở tung đồng xu, 1 món (nhanh) · 3 món (3 tia sáng) · **5 món Penta Chest (đèn disco + pháo hoa + nhạc cao trào!)**, bấm `DONE` hoặc `Space`/`Esc` bỏ qua nhanh!
   - `VsPauseModal.tsx`: Cột trái hiện **đủ 16 chỉ số thực tế đang có**, cột phải có 2 tab **`🗺️ Bản đồ & Đồ sàn`** và **`📖 Grimoire (Bảng Công Thức Tiến Hóa)`**, kèm nút `Options`, `Resume`, `Quit` (chấm công & lưu Vàng).
   - `VsResultModal.tsx`: Màn **`STAGE COMPLETED`** / **`GAME OVER`** in bảng thống kê chi tiết từng vũ khí (Level, Tổng Damage, Thời gian giữ, DPS), Tổng quái hạ, Vàng kiếm được, tự động gửi `submitRun` lưu về D1 + hiện danh sách Mở khóa mới!

4. Kết nối `VampireSurvivorsApp.tsx` nối mượt toàn bộ vòng lặp: Load save D1 → Main Menu → Shop PowerUp → Char Select → Stage Select → 60 FPS Canvas Game → Result → Lưu D1.
5. Chạy `npm run check:fast` đảm bảo PASS 100%.
```

---

## PROMPT VS-4 — Mở Rộng Đủ 100% Base Game (22 Tướng, 18 Vũ Khí & Tiến Hóa/Union, 7 Màn, 22 Arcanas, Limit Break, Compendium)
- **Model:** **GPT-6.3 Astra (`High`)** · Mở **`+ New Chat`**

```text
Hãy đọc (áp dụng `matau-token-saver` — batch đọc song song, không dump cả file dài):
1. `AGENTS.md`, `docs/game-briefs/vampire-survivors-GAME.md`, `docs/references/vampire-survivors/VS_WIKI_TABLES.md`
2. `.agents/skills/{matau-token-saver, matau-vampire-survivors-spec, roguelike}/SKILL.md`
3. Top exports của `frontend/src/solo-vault/vampire-survivors/data/catalog-*.ts` và `engine/{step.ts, weapons-core.ts, weapons-evo.ts}`.

NHIỆM VỤ SPRINT 4 (HOÀN TẤT 100% NỘI DUNG BASE GAME CHUẨN GỐC — GIỮ MỌI FILE LOGIC `<= 260 DÒNG`, ĐẶT DATA VÀO `catalog-*.ts`):

1. **Đủ 18+ Vũ Khí Gốc, 18 Tiến Hóa, 2 Hợp Nhất (`Vandalier`, `Phieraggi`) & 2 Siêu Vũ Khí (`Infinite Corridor`, `Crimson Shroud`):**
   - Bổ sung 10 vũ khí còn lại + vũ khí riêng của tướng (`santa_water → la_borra`, `runetracer → no_future` **nảy đúng 4 cạnh Camera**, `lightning_ring → thunder_loop`, `pentagram → gorgeous_moon`, `gatti_amari → vicious_hunger`, `song_of_mana → mannajja`, `shadow_pinion → valkyrie_turner`, `peachone + ebony_wings → vandalier` **giải phóng 1 ô vũ khí!**, `phiera + eight_sparrow + tiragisu → phieraggi`, `clock_lancet + rings → infinite_corridor` **chia đôi máu quái kể cả Red Death**, `laurel + metaglios → crimson_shroud` **kẹp sát thương nhận `<= 10 HP`**, `bone`, `cherry_bomb`, `carrello`, `celestial_dusting`, `vento_sacro → fuwalafuwaloo`, `victory_sword → sole_solution`).
   - *(Nếu `effects-renderer.ts` đã tồn tại từ VS-2 thì bổ sung hiệu ứng vẽ tương ứng cho các vũ khí mới; nếu chạy VS-4 trước VS-2 thì chỉ cần hoàn tất logic/metadata vũ khí trong `engine/` và `data/` để VS-2 vẽ 1 lần).*

2. **Đủ 22 Tướng Base Game + 7 Màn Chơi + Quan Tài Mở Tướng Trên Bản Đồ:**
   - Nạp đủ 14 tướng còn lại từ `VS_WIKI_TABLES.md` (Lama, Suor Clerici, Dommario, Christine, Pugnala, Giovanna, Poppea, Concetta, Mortaccio, Yatta Cavallo, Bianca Ramba, O'Sole Meeo, Zi'Assunta, Queen Sigma & Mask of the Red Death) với đúng nội tại theo cấp & điều kiện mở khóa.
   - Nạp đủ **5 Màn Chính** (*Mad Forest, Inlaid Library* kẹp hành lang ngang, *Dairy Plant* có tường/xe đẩy, *Gallo Tower* kẹp tháp dọc, *Cappella Magna*) + **2 Màn Bonus** (*Moongolow* 15p đủ 16 passive vòng tròn, *The Bone Zone* không gà hồi máu +50% Vàng), kèm **Quan Tài tướng** trên bản đồ (đến gần đánh sạch vòng lính bảo vệ để mở khóa tướng mới y hệt bản gốc!).

3. **Hệ Thống 22 Arcanas (`0 – XXI`), Limit Break & Inverse Mode:**
   - Nạp đủ **22 thẻ Arcana (`0 – XXI`)** (chọn ở phút `0:00`, `11:00`, `21:00` khi bật công tắc `Arcanas`), cài hiệu ứng chuẩn cho các Arcana kinh điển (`Game Killer`, `Gemini`, `Awake`, `Sarabande of Healing`, `Mad Groove` kéo toàn bộ đồ sàn mỗi 2 phút, `Disco of Gold` kích Gold Fever + hồi máu theo vàng, `Slash`, `Silent Old Sanctuary` thưởng trống ô vũ khí, `Blood Astronomia`...).
   - Cài **Limit Break** (khi toàn bộ vũ khí đã Max, lên cấp tiếp tục cộng vô hạn Might/Area/Speed/Amount/Cooldown cho vũ khí ngẫu nhiên hoặc tự chọn!).

4. **Dữ Liệu Compendium (Collection / Unlocks / Bestiary) & Master Unlock:**
   - Hoàn thiện đầy đủ dữ liệu & logic tính tiến độ **Collection** (% hoàn thành mọi vũ khí/tiến hóa/bị động/đồ sàn), **Unlocks** (checklist điều kiện mở tướng/màn/modifier), **Bestiary** (quái đã gặp, số hạ gục, số lần bị giết) và **`masterUnlock`** cho `OWNER` (tặng `500,000 Gold`, tắt đi khôi phục từ `vs_alternate_saves`). *(Nếu lớp `ui/` từ VS-3 đã có thì dựng luôn `VsCompendiumModal.tsx`; nếu chạy VS-4 trước VS-3 thì xuất sẵn selector/helper sạch để VS-3 gắn UI 1 lần).*

5. Cập nhật `vs-verify.test.ts` phủ **đủ 10/12 Golden Cases Solo** (thêm Union `Vandalier` giải phóng ô, Runetracer camera bounce, Infinite Corridor/Crimson Shroud đánh Red Death) + chạy `npm run check:fast` PASS 100%.
```

---

## PROMPT VS-5 — Online Co-op 2–4 Người: Durable Object `VsCoopRoomServer` & Host-Authoritative 20Hz Netcode
- **Model:** **GPT-6.3 Astra (`High`)** · Mở **`+ New Chat`**

```text
Hãy đọc (áp dụng `matau-token-saver` — đọc song song các file liên quan):
1. `AGENTS.md`, `docs/VAMPIRE_SURVIVORS_MASTER_PLAN.md`, `docs/game-briefs/vampire-survivors-GAME.md`
2. `.agents/skills/{matau-token-saver, matau-vampire-survivors-spec, durable-objects, workers-best-practices}/SKILL.md`
3. `backend/wrangler.toml`, `backend/src/index.ts`, `backend/src/contracts/vampire-survivors.ts`, và `backend/src/solo-vault/auth/security.ts`.

NHIỆM VỤ SPRINT 5 (DỰNG BACKEND + NETCODE CO-OP ONLINE 2–4 NGƯỜI CHUẨN GỐC, TIẾT KIỆM 100% CLOUDFLARE FREE TIER — MỌI FILE `<= 260 DÒNG`):

1. **Durable Object Phòng Co-op (`backend/src/solo-vault/vampire-survivors/coop-do.ts`):**
   - Khai báo `VsCoopRoomServer` trong `backend/src/index.ts` và binding `VS_COOP_ROOM` (`migration v2`) trong `backend/wrangler.toml` + `bindings.d.ts`.
   - Route WebSocket `GET /api/solo/vs/coop/:code`: xác thực phiên người dùng bằng token truyền qua `Sec-WebSocket-Protocol` (`vs.token.<bearer>`, KHÔNG đặt token lên URL!), xác minh trực tiếp qua bảng `solo_sessions` / `solo_users`.
   - Quản lý `VsCoopLobbyState`: tối đa 4 người (`slot 0..3`), **không cho chọn trùng tướng** trong cùng phòng, Host chọn màn/modifiers/`cameraMode` (`tether` | `free`), tự tính `maxWeaponsPerPlayer` (`2P→4`, `3P→3`, `4P→2`).
   - Khi đang chơi (`PLAYING`): chỉ **relay** siêu nhẹ gói `guest_input`, `guest_pick`, `guest_claim_chest` lên Host và phát `host_snapshot` (mảng số nén 15–20 Hz) xuống 1–3 Guest — **không chạy physics trên Worker** để giữ miễn phí Cloudflare!
   - **Host Migration tự động:** Lưu bản `lastCheckpointJson` mới nhất Host gửi mỗi 5 giây; nếu Host ngắt kết nối quá 5 giây, DO tự gửi `{ type: "promote_host", newHostSlot, lastCheckpointJson }` phong người kế tiếp làm Host tiếp tục ván không đứt quãng!

2. **Nâng Cấp Engine Hỗ Trợ Đa Người Chơi 1–4P Chuẩn Luật Co-op Gốc (`engine/step.ts`, `engine/drops.ts`):**
   - Hỗ trợ mảng `players: PlayerState[]` (1 đến 4 người):
     + **Giới hạn ô vũ khí & bị động chuẩn gốc:** `1P: 6/6`, `2P: 4/4`, `3P: 3/3`, `4P: 2/2`.
     + **Thanh XP dùng chung & Lên cấp luân phiên:** `activePickerSlot = (lastPicker + 1) % players.length` (kèm đếm ngược `20s` tự chọn thẻ đầu nếu đồng đội AFK).
     + **Quan Tài hồi sinh (`COFFIN`):** Hết máu biến thành Quan Tài, thanh `coffinProgress` tự đầy sau `15s` (tăng `+5s` mỗi lần gục tiếp theo) → hồi sinh 50% HP + 2.5s bất tử + đẩy lùi quái. Chỉ `GAME_OVER` khi toàn bộ người chơi đang ở trạng thái `COFFIN`.
     + **Vật phẩm độc quyền Co-op — `Friendship Amulet`:** Xuất hiện trong pool Level-Up & Rương khi `players.length > 1`; nhặt/chọn cộng **+1 cấp vũ khí ngẫu nhiên cho TẤT CẢ người chơi cùng lúc**!
     + **2 chế độ Camera:** `tether` (khóa mọi người chơi sống trong khung nhìn chung chuẩn gốc) hoặc `free` (mỗi người tự do di chuyển quanh map).

3. **Co-op Client Sync & 60 FPS Interpolation (`frontend/src/solo-vault/vampire-survivors/coop/`):**
   - `coop-client.ts`: Kết nối WebSocket có tự nối lại gọn.
   - `coop-host.ts`: Nhận input từ 1–3 Guest, chạy `step()` 60 FPS cục bộ, đóng gói mảng số nén `VsCoopHostSnapshot` gửi `20 Hz` + checkpoint `0.2 Hz`.
   - `coop-guest.ts`: Gửi `(dx, dy)` khi đổi hướng, nhận snapshot 20 Hz và **nội suy vị trí mượt 60 FPS (lerp)** xuất trạng thái render sạch cho `canvas-renderer.ts` (nếu chạy VS-5 trước VS-2 thì xuất interface chuẩn để VS-2/VS-6 cắm vào), tự phát SFX/số damage cục bộ, và nhận quyền chạy Host mượt nếu nhận `promote_host`.

4. Hoàn thiện **đủ 12/12 Golden Cases** (thêm Case #11 Co-op slot caps & alternating turns, Case #12 Coffin auto-revive & Friendship Amulet) + test `coop-do.test.ts` mô phỏng 4 socket & Host Migration → chạy `npm run check:fast` PASS 100%.
```

---

## PROMPT VS-6 — Giao Diện Phòng Chờ Co-op, HUD Co-op 2–4P & Tối Ưu Mobile Ngang/Dọc
- **Model:** **Gemini Neon (`High`)** · Mở **`+ New Chat`**

```text
Hãy đọc (áp dụng `matau-token-saver` — xem ảnh `07_coop_4_players.jpg` đúng 1 lần):
1. `AGENTS.md`, `docs/VAMPIRE_SURVIVORS_MASTER_PLAN.md`
2. `.agents/skills/{matau-token-saver, matau-vampire-survivors-spec, game-ui-ux}/SKILL.md`
3. `frontend/src/contracts/vampire-survivors.ts`, `frontend/src/solo-vault/vampire-survivors/coop/{coop-client.ts, coop-host.ts, coop-guest.ts}` và xem 1 lần `docs/references/vampire-survivors/07_coop_4_players.jpg`.

NHIỆM VỤ SPRINT 6 (HOÀN THIỆN TRẢI NGHIỆM CO-OP ONLINE 2–4P TRÊN PC & MOBILE — MỌI FILE `<= 260 DÒNG`):

1. **Màn Phòng Chờ Co-op (`ui/VsCoopLobby.tsx`):**
   - Nối trực tiếp vào nút **`👥 CO-OP ONLINE (2–4P)`** ở `VsMainMenu.tsx` (hỗ trợ cả mở link mời `/vampire-survivors?coop=MT8492` vào thẳng phòng!).
   - Tạo phòng sinh **Mã phòng 6 ký tự** + nút **Copy link mời** + ô nhập mã vào phòng bạn bè.
   - 4 ô người chơi (màu vòng chân riêng biệt: P1 Xanh dương · P2 Đỏ · P3 Vàng · P4 Xanh lá), lưới chọn tướng **tự khóa tướng người khác đã chọn**, nút **Sẵn sàng**.
   - Bảng Host chọn Màn chơi, Modifiers (`Hyper/Hurry/Arcanas/Endless/Limit Break`) và **chuyển nhanh chế độ Camera: `🔒 Chung màn hình (Chuẩn gốc)` / `🧭 Camera riêng (Thoáng cho Mobile)`** + hiện rõ số ô đồ mỗi người (`4/4`, `3/3`, `2/2`).

2. **HUD & Trực Quan Trong Trận Co-op (`ui/VsCoopHud.tsx` + cập nhật `canvas-renderer.ts`):**
   - Góc trái trên hiện đủ **ô vũ khí & bị động của bản thân** với **các ô bị khóa đóng dấu gạch chéo đỏ/xám** y hệt bản gốc (`6/4/3/2`), kèm thanh trạng thái gọn của 1–3 đồng đội (tên, vòng màu, thanh HP hoặc tiến độ hồi sinh Quan Tài!).
   - Trên Canvas: Vẽ **vòng tròn màu dưới chân từng đồng đội**, tên gọn phía trên, **Quan Tài phát sáng + thanh tiến độ hồi sinh**, và **mũi tên màu chỉ hướng đồng đội / Quan Tài ở mép màn hình** khi chơi `Free-Cam`!
   - **Overlay Lên Cấp Luân Phiên:** Khi đến lượt mình → mở `VsLevelUpModal` có vạch đếm ngược 20s; khi đến lượt đồng đội → hiện khung bán trong suốt gọn *"⏳ Đang chờ [Tên đồng đội] chọn nâng cấp (18s)..."* hiển thị trực tiếp các lựa chọn của đồng đội (để cả nhóm bàn chiến thuật!).
   - Kết thúc trận Co-op: gửi `submitRun` cộng thưởng Vàng & mở khóa về tài khoản từng người chơi tham gia!

3. **Tối Ưu Điện Thoại (iPhone Dọc & Ngang `390×844` / `844×390`):**
   - Tinh chỉnh HUD Co-op, Shop PowerUp, Chọn Tướng và Modal Level-Up không bị che khuất bởi Virtual Joystick hoặc tai thỏ (`env(safe-area-inset-*)`).

4. Chạy `npm run check:fast` đảm bảo PASS 100%.
```

---

## PROMPT VS-7 — Stress-Test 1.000 Quái @ 60 FPS, Playtest Co-op 2 Tab & Chốt Production
- **Model:** **GPT-6.3 Astra (`Medium` — chỉ bật `High` nếu phát hiện lỗi desync Co-op khó)** · Mở **`+ New Chat`**

```text
Hãy đọc `AGENTS.md`, `docs/VAMPIRE_SURVIVORS_MASTER_PLAN.md` và `.agents/skills/{matau-token-saver, web-game-playtest, web-perf}/SKILL.md`.

NHIỆM VỤ SPRINT 7 (QA TOÀN DIỆN & CHỐT TRIỂN KHAI — NHỚ RESIZE ẢNH CHỤP `<=1280px` TRƯỚC KHI XEM ĐỂ TIẾT KIỆM TOKEN):

1. **Kiểm định tĩnh & toàn bộ test hệ thống:**
   - Chạy `npm run check:full` (`sync`, `verify`, `typecheck`, `test:quiet`) — đảm bảo 100% file `<= 260 dòng`, 12/12 Golden Cases & 3/3 Mutation Tests PASS, và toàn bộ test cũ của Balatro + 7 game bài PASS nguyên vẹn.
2. **Stress-Test Hiệu Năng & Trình Duyệt Thật (Desktop `1440×900` + Mobile `390×844`):**
   - Khởi chạy local `backend` (`db:migrate:local` áp `0006_vampire_survivors.sql`) + `frontend`.
   - Kiểm tra trọn luồng: Sảnh Cao Cấp `#08` → bấm Vampire Survivors hiện `PremiumGameInfoModal` (3 ảnh preview) → `Vào chơi ngay` → Main Menu → mua PowerUp & bấm `Refund 100%` → chọn tướng → chơi `Mad Forest (Hurry)` → kiểm tra FPS thực tế khi spawn 1.000 quái, kiểm Level-Up, Rương 1/3/5, Pause/Grimoire, và Result lưu Vàng lên D1.
   - Mở **2 tab trình duyệt đồng thời** (2 tài khoản khác nhau) vào Co-op Online qua mã phòng 6 ký tự → xác nhận chọn tướng không trùng, giới hạn `4/4` ô, XP chung luân phiên, Quan Tài hồi sinh và không lỗi console.
3. **Rà soát Song Ngữ `VI / EN` & Cô Lập Hệ Thống:**
   - Đổi ngôn ngữ `VI ↔ EN` rà sạch chữ còn hardcode.
   - Xác nhận Balatro (`/balatro`), Admin (`/admin`) và Sảnh Chính (`/`) hoạt động nguyên vẹn 100%.
4. Sửa sạch các lỗi tìm thấy (nếu có) và chạy lại `npm run check:fast` PASS 100% trước khi chốt báo cáo bàn giao gọn.
```
