# MASTER PRODUCTION PLAN — **Vampire Survivors (100% Base Game + Online Co-op 2–4P)** trên **MaTau Game**

> **Vai trò lập kế hoạch:** Senior Game Product Manager & Technical Producer (10+ năm kinh nghiệm Web/Action Roguelike).
> **Mục tiêu:** Dựng bản clone **giống 100% Vampire Survivors gốc** (Menu, Tướng, Chức năng từng tướng, Shop PowerUps, Vũ khí Lv1–8 + Tiến hóa/Hợp nhất, Màn chơi 30 phút + Red Death, Rương 1/3/5, Arcanas, Collection/Bestiary/Unlocks) **cộng thêm chế độ Co-op Online 2–4 người qua mạng** (vượt trội bản Steam gốc vốn chỉ chơi chung 1 máy), tích hợp gọn vào khu **`👑 Game Cao Cấp`** của **MaTau Game**, chạy mượt **60 FPS** trên cả PC & điện thoại.
> **Chiến lược dài hạn:** Phục vụ anh & bạn bè chơi kín trước bằng tài khoản `OWNER/ADMIN/PLAYER` sẵn có; kiến trúc tách rời **Engine** khỏi **Skin/Catalog** để sau này nếu đông người chơi muốn thương mại hóa chỉ cần thay bộ sprite & tên thương hiệu mà không phải viết lại 1 dòng logic.

---

## PHẦN 1. TỔNG QUAN KIẾN TRÚC & RANH GIỚI KHÓA CỨNG TRONG `MaTau-Game`

### 1.1. Vị trí gắn sạch trực tiếp vào khu `solo-vault` (chung web với Balatro)
- **Tích hợp đúng luồng thực tế của `MaTau-Game` (sau đợt cập nhật Aurora Glass + Owner/Admin):**
  - `frontend/src/main.tsx`: mở rộng regex vault route sang `/^\/(balatro|vampire-survivors|admin|solo(\/admin)?)\/?$/`.
  - `frontend/src/solo-vault/Gate.tsx`: map `/vampire-survivors` → `slug = "vampire-survivors"`, giữ nguyên kiểm tra `usePremiumAccess()` và truyền thẳng `session: SoloSession` (`OWNER / ADMIN / PLAYER`) vào `<game.App />`.
  - `frontend/src/solo-vault/premiumGames.ts`: đăng ký game thứ 2 ngay dưới `balatro` (`slug: "vampire-survivors"`, `modes: ["solo", "coop"]`, 3 ảnh preview trong `PremiumGameInfoModal`, `App: lazy(() => import("./vampire-survivors/VampireSurvivorsApp"))`).
  - `backend/src/solo-vault/index.ts`: gắn `solo.route("/vs", vsRoutes)` **ngay sau middleware `session(c)`** để kế thừa 100% xác thực token, CORS, phân quyền `OWNER/ADMIN/PLAYER`, không viết lại 1 dòng auth nào!
  - `backend/migrations/0006_vampire_survivors.sql`: tạo bảng D1 `vs_profiles` & `vs_alternate_saves` (khóa ngoại `user_id` tới `solo_users(id)`, cô lập 100% với `solo_saves` của Balatro).
  - `backend/wrangler.toml` + `backend/src/index.ts`: bổ sung Durable Object `VS_COOP_ROOM` (`VsCoopRoomServer`, migration `v2`) và route WebSocket `/api/solo/vs/coop/:code` xác thực qua `Sec-WebSocket-Protocol` (không để secret trên URL).
- **Cấu trúc thư mục khớp chuẩn `solo-vault/` (dễ mở rộng sang game thứ 3 như Slay the Spire):**
  - `backend/src/contracts/vampire-survivors.ts` *(đồng bộ sang `frontend/src/contracts/` bằng `npm run sync`)*
  - `backend/src/solo-vault/vampire-survivors/` *(D1 save `saves.ts`, Durable Object `coop-do.ts`, test xác thực `rea-games`)*
  - `frontend/src/solo-vault/vampire-survivors/` *(Pure Headless 60 FPS Engine + Canvas Renderer + Audio + Co-op Client + Gothic Pixel UI)*
  - `frontend/public/games/vampire-survivors/` *(Texture Atlas CC0 `atlas.png`, font pixel, 3 ảnh preview cho `PremiumGameInfoModal`)*
  - `docs/game-briefs/vampire-survivors-GAME.md` *(Đặc tả chuyên sâu chuẩn `rea-games`: 9 pha/tick, 10 quirks gốc, 12 Golden Cases + 3 Mutation Tests)*
  - `docs/references/vampire-survivors/` *(7+ frame gameplay từ YouTube + bảng số liệu Wiki gốc)*

### 1.2. Luật bất khả xâm phạm (`DO NOT TOUCH`)
- **KHÔNG sửa** bất kỳ file nào của 7 game multiplayer (`games/`, `games-ui/`), **KHÔNG sửa** logic/bàn chơi `Balatro` (`BalatroTable.tsx`, `SoloMenu.tsx`, `solo_saves`), và **KHÔNG phá** vỏ `#08 Frosted Aurora Glass` vừa hoàn thiện.
- **Tuân thủ `scripts/verify-structure.mjs` (`<= 260 dòng/file`):** Toàn bộ bảng dữ liệu lớn (Tướng, Vũ khí Lv1–8, Quái, Wave, Arcanas, PowerUps) đặt tên bắt đầu bằng **`catalog-*.ts`** (được miễn giới hạn dòng); toàn bộ file logic/UI tách gọn `< 240 dòng/file`.
- **Áp dụng đúng phần tinh hoa của `rea-games`:** Giữ nguyên **100% phương pháp phân tích tất định, 9 pha/tick, 10 quirks gốc, Golden Trace & 3 Mutation Tests** trong `docs/game-briefs/vampire-survivors-GAME.md`; **ngoại lệ duy nhất** là giữ nguyên tên gốc `Vampire Survivors` cho phân khu kín `/vampire-survivors` (vẫn dùng sprite CC0 sạch bản quyền & tách `catalog-*.ts` để dễ đổi IP thương mại sau này).

---

## PHẦN 2. BỘ SKILL, REPO MÃ NGUỒN MỞ & TÀI NGUYÊN CẦN CHUẨN BỊ TRƯỚC KHI CODE (SPRINT 0)

### 2.1. Bộ Skill cho AI Agent (`GPT-6.3 Astra` & `Gemini Neon`)
**A. 5 Skill mới cần cài thêm từ `gamedev-skills/awesome-gamedev-agent-skills`** *(dùng chung cho cả Gemini & Codex trong `.agents/skills/`)*:
1. **`skills/genres/roguelike`** — Thiết kế pool vật phẩm theo trọng số, độ hiếm, meta-progression & mở khóa.
2. **`skills/workflows/game-loop`** — Vòng lặp fixed-timestep `1/60s` (`dt` cố định, pause/resume sạch, không trôi vật lý trên màn hình 120Hz/144Hz).
3. **`skills/disciplines/performance-optimization`** — **Object Pooling**, **Spatial Hash Grid**, vẽ batch Canvas 2D, chống GC stutter khi có 1.000+ thực thể @ 60 FPS.
4. **`skills/disciplines/physics-tuning`** — Tinh chỉnh lực đẩy lùi (knockback), độ rộng hitbox/hurtbox khoan dung (player hurtbox nhỏ hơn sprite 30% cho cảm giác né đạn công bằng & mượt).
5. **`skills/web-engines/web-game-playtest`** — Kịch bản kiểm thử Canvas tự động trên trình duyệt thật.

**B. 1 Skill riêng của dự án cần tạo ở Sprint 0:**
- **`.agents/skills/matau-vampire-survivors-spec/SKILL.md`** — Khóa cứng:
  - Quy tắc vẽ **100% thực thể game trên 1 HTML5 Canvas 2D** (cấm dùng React DOM vẽ quái/đạn/ngọc!).
  - Công thức chuẩn gốc: XP curve (`L20 +600`, `L40 +2400`), PowerUp price scaling, Cooldown cap `-90%`, Chest roll `5 → 3 → 1` theo Luck, Red Gem auto-condensing.
  - Luật Co-op chuẩn gốc (`6/4/3/2` slot, XP chung luân phiên, Quan Tài, Friendship Amulet, Host-Authoritative 20Hz).

**C. Kết hợp các Skill sẵn có trong dự án:**
- `game-feel` (hitstop nhẹ, flash trắng khi trúng đòn, số damage nảy, rung màn hình lúc rương/boss)
- `game-ui-ux` (khung UI pixel gothic, đọc rõ trên mobile)
- `audio-design` (nhạc gothic synth + SFX nhặt ngọc tăng pitch liên hoàn + nhạc rương 1/3/5)
- `durable-objects` + `workers-best-practices` (cho phòng Co-op Online 2–4P)
- `matau-architecture-guard` + `web-perf`

### 2.2. Kho Repo Mã Nguồn Mở (MIT) & Bộ Asset Pixel Chuẩn
| Hạng mục | Nguồn khuyến nghị | Giấy phép | Dùng để làm gì |
|---|---|---|---|
| **Engine Canvas 60 FPS tham chiếu** | `ricardo-foundry/canvas-vampire-survivors` | **MIT** | Đối chiếu vòng lặp HTML5 Canvas thuần 0-dependency, cấu trúc vũ khí/tiến hóa, file `BALANCE.md`. |
| **Cấu trúc TypeScript + Test Canvas** | `syrox11/precursor-survivors` | **MIT** | Đối chiếu tách module TypeScript sạch & viết unit/e2e test cho game survivor. |
| **Cấu trúc dữ liệu gốc** | `SurvivatonsAndMore/VampireSurvivorsFiles` + *Vampire Survivors Wiki* | Tham chiếu thông số | Chép chuẩn 100% bảng thông số Lv1–8, giá PowerUp, wave 30 phút, công thức tiến hóa (lưu vào `docs/references/vampire-survivors/wiki-tables/`). |
| **Đồ họa Pixel Gothic (Sprite)** | **0x72 `16x16 DungeonTileset II`** *(itch.io)* + bộ icon vũ khí/vật phẩm pixel đóng gói thành **1 Texture Atlas** (`atlas.png`) | **CC0 (Public Domain)** | Tướng, quái (dơi, xương, ma, hiệp sĩ, sói, thần chết), gạch nền rừng/thư viện/nhà máy sắc nét kiểu Gothic như bản gốc, **an toàn 100% nếu sau này kinh doanh**. |
| **Frame đối chiếu UI/Gameplay** | Đã tải sẵn 7 frame từ YouTube tại `docs/references/vampire-survivors/01..07.jpg` *(sẽ bổ sung thêm frame Menu, Level-Up, Pause, Bestiary ở Sprint 0)* | Tham chiếu UI | Cho Gemini Neon nhìn trực tiếp bố cục HUD, Shop PowerUp, Rương 5 món & Co-op 4 người. |

---

## PHẦN 3. ĐẶC TẢ CHI TIẾT 100% GIỐNG GAME GỐC (PRODUCT SPEC)

### 3.1. Luồng Menu & Màn Hình Ngoài Trận (Chuẩn 100% Vampire Survivors)
1. **Title / Main Menu (Nền Gothic đỏ thẫm + Logo Vampire Survivors + nhân vật đứng dưới):**
   - Góc trên phải: **Thanh Vàng (`🪙 Gold`)** + nút **`OPTIONS`** (Âm lượng nhạc/SFX, Hiện số damage, Rung màn hình, Joystick hiển thị, Song ngữ `VI/EN`, nút thoát về Sảnh MaTau).
   - Giữa: 2 nút lớn nổi bật: **`▶ START (SOLO)`** · **`👥 CO-OP ONLINE (2–4P)`**.
   - Hàng nút đáy 4 cột chuẩn gốc: **`POWERUP`** · **`COLLECTION`** · **`UNLOCKS`** · **`BESTIARY`** *(+ nút `⚡ MASTER` chỉ hiện với `OWNER`)*.
2. **Màn Chọn Tướng (`Character Selection`):**
   - Lưới thẻ tướng có ảnh pixel động (idle animation), viền xanh dương cổ điển; tướng chưa mở hiện bóng đen + điều kiện mở khóa; tướng đã mở nhưng chưa mua hiện giá Vàng (áp đúng luật gốc: **giá tăng `+10%` cho mỗi tướng đã sở hữu**!).
   - Khung dưới hiển thị chi tiết tướng đang chọn: Tên, Vũ khí khởi đầu (icon), Mô tả nội tại theo cấp, và bảng **16 chỉ số hiện tại** (đã cộng sẵn PowerUp!).
   - Nút bật/tắt **`Eggs`** (nếu có) và nút **`CONFIRM`** sang Chọn Màn.
3. **Màn Chọn Màn Chơi (`Stage Selection`):**
   - Danh sách cuộn dọc từng màn (ảnh nền nhỏ + tên + thời lượng `30:00` + tỷ lệ Vàng/May mắn/Tốc độ + icon các **vật phẩm sàn có sẵn** trên màn đó).
   - Hàng công tắc **Stage Modifiers** ở đáy (mở khóa dần theo tiến độ hoặc qua Master):
     - **`Hyper`** *(quái nhanh hơn, tăng tốc di chuyển & +50% Vàng)*
     - **`Hurry`** *(đồng hồ chạy nhanh ×2 — nén ván 30 phút còn 15 phút, cực hợp chơi nhanh trên web!)*
     - **`Arcanas`** *(chọn thẻ bài Arcana ở phút 0:00, 11:00, 21:00)*
     - **`Inverse`** *(đảo màu/bố cục + tăng độ khó & +200% Vàng/May mắn)*
     - **`Endless`** *(bỏ Thần Chết phút 30, quái mạnh dần vô hạn)*
     - **`Limit Break`** *(vũ khí đạt cấp 8 tiếp tục nâng chỉ số vô hạn thay vì chỉ nhận Vàng)*

### 3.2. Shop Tiền Vàng (`PowerUp Shop`) — Đúng 100% Công Thức & 20 Mục Gốc
- **Công thức giá chuẩn gốc (bắt buộc cài chính xác tuyệt đối):**
  $$\text{Price} = \text{BaseCost} \times (1 + \text{RankBought}) \times \left(1 + \frac{\text{TotalRanksBought}}{10}\right)$$
- **Nút `REFUND POWERUPS`:** Hoàn trả **100% Vàng** bất cứ lúc nào để người chơi reset thứ tự mua tối ưu (mua món đắt trước khi `TotalRanksBought` còn thấp).
- **Đủ 20 PowerUps gốc:**

| PowerUp | Hiệu ứng mỗi bậc | Max Rank | Giá gốc (`BaseCost`) |
|---|---|---:|---:|
| **Might** | +5% Sát thương | 5 | 200 |
| **Armor** | -1 Sát thương nhận vào (cộng thẳng) | 3 | 600 |
| **Max Health** | +10% Máu tối đa | 3 | 200 |
| **Recovery** | +0.1 HP hồi/giây | 5 | 200 |
| **Cooldown** | -2.5% Hồi chiêu | 2 | 900 |
| **Area** | +5% Phạm vi đánh | 2 | 300 |
| **Speed** | +10% Tốc độ đạn | 2 | 300 |
| **Duration** | +15% Thời gian tồn tại chiêu | 2 | 400 |
| **Amount** | +1 Số lượng đạn/đòn mọi vũ khí | 1 | 5,000 |
| **MoveSpeed** | +5% Tốc độ chạy | 2 | 100 |
| **Magnet** | +25% Bán kính hút ngọc | 5 | 100 |
| **Luck** | +10% May mắn (Rương 3/5, Crit, Drop) | 5 | 100 |
| **Growth** | +3% Kinh nghiệm nhận thêm | 5 | 200 |
| **Greed** | +10% Vàng nhận thêm | 5 | 100 |
| **Curse** | +10% Tốc độ/Máu/Số lượng quái | 5 | 166 |
| **Revival** | +1 Mạng hồi sinh trong trận | 1 *(+1 mở sau)* | 10,000 |
| **Reroll** | +1 Lượt đổi lựa chọn khi lên cấp | 4 | 200 |
| **Skip** | +1 Lượt bỏ qua khi lên cấp | 4 | 100 |
| **Banish** | +1 Lượt loại vĩnh viễn món khỏi ván | 4 | 500 |
| **Seal** | Khóa vĩnh viễn món khỏi pool trước khi chơi | 10 | 10,000 |

### 3.3. Danh Sách Tướng & Chức Năng Từng Tướng (Base Game Roster)
- **Đợt 1 (8 tướng kinh điển mở chơi ngay ở Sprint 3):**
  1. **Antonio Belpaese** *(Miễn phí)* — Vũ khí: **Whip** · Nội tại: +10% Might mỗi 10 cấp (tối đa +50% ở Lv50), +20 Max HP, +1 Armor.
  2. **Imelda Belpaese** *(10g)* — Vũ khí: **Magic Wand** · Nội tại: +10% Growth (XP) mỗi 10 cấp (tối đa +30%).
  3. **Pasqualina Belpaese** *(10g)* — Vũ khí: **Runetracer** · Nội tại: +10% Projectile Speed mỗi 10 cấp (tối đa +30%).
  4. **Gennaro Belpaese** *(10g)* — Vũ khí: **Knife** · Nội tại: **+1 Amount vĩnh viễn** cho mọi vũ khí, +20 Max HP.
  5. **Arca Ladonna** *(500g — mở khi Fire Wand Lv4)* — Vũ khí: **Fire Wand** · Nội tại: -5% Cooldown mỗi 10 cấp (tối đa -15%), +10% Might.
  6. **Porta Ladonna** *(500g — mở khi Lightning Ring Lv4)* — Vũ khí: **Lightning Ring** · Nội tại: +30% Area vĩnh viễn, khởi đầu có bonus -90% Cooldown giảm dần tới Lv4.
  7. **Poe Ratcho** *(500g — mở khi Garlic Lv7)* — Vũ khí: **Garlic** · Nội tại: +25% Magnet (bán kính hút rộng), -30 Max HP.
  8. **Krochi Freetto** *(500g — mở khi hạ 100k quái / hoặc hạ 10k ở bản web)* — Vũ khí: **Cross** · Nội tại: +30% MoveSpeed, khởi đầu **+1 Revival** và thêm **+1 Revival ở Lv33**.
- **Đợt 2 (14 tướng mở rộng hoàn tất 100% Base Game ở Sprint 4):**
  - **Lama Ladonna** *(Axe · +Might/MoveSpeed/Curse mỗi 10 cấp)*
  - **Suor Clerici** *(Santa Water · +0.5 Recovery, +50 Max HP, bonus Area lớn đầu trận)*
  - **Dommario** *(King Bible · +40% Duration & Speed, -40% MoveSpeed)*
  - **Christine Davain** *(Pentagram · bắt đầu Lv2, +30% MoveSpeed, -25% Cooldown, -50 Max HP)*
  - **Mortaccio** *(Bone · +1 Amount mỗi 20 cấp tới Lv60)*
  - **Yatta Cavallo** *(Cherry Bomb · +1 Amount mỗi 20 cấp tới Lv60)*
  - **Bianca Ramba** *(Carréllo · +1 Amount mỗi 20 cấp tới Lv60)*
  - **O'Sole Meeo** *(Celestial Dusting · +1 Amount mỗi 20 cấp tới Lv60)*
  - **Pugnala Provola** *(Phiera + Eight The Sparrow · +1% Might mỗi cấp, mở từ Quan Tài ở Mad Forest)*
  - **Giovanna Grana** *(Gatti Amari · +1% Projectile Speed mỗi cấp, mở từ Quan Tài Inlaid Library)*
  - **Poppea Pecorina** *(Song of Mana · +1% Duration mỗi cấp, mở từ Quan Tài Dairy Plant)*
  - **Concetta Caciotta** *(Shadow Pinion · +1% Area mỗi cấp, mở từ Quan Tài Gallo Tower)*
  - **Zi'Assunta Belpaese** *(Vento Sacro · +0.5% Might/Speed/Duration/Area mỗi cấp, mở từ Quan Tài Cappella Magna)*
  - **Queen Sigma** *(Victory Sword · mở khi hoàn tất Collection)* & **Mask of the Red Death** *(Death Spiral · mở khi hạ Red Death phút 30)*.

### 3.4. Hệ Thống Vũ Khí (Lv1–8), Bị Động & Cây Tiến Hóa / Hợp Nhất Chuẩn Gốc
- **Quy tắc tiến hóa chuẩn gốc:** Vũ khí đạt **Level 8** + đang giữ **Passive tương ứng** (bất kỳ cấp nào, trừ bộ Ring/Metaglio cần Max) + mở **Rương Boss sau phút 10:00** *(hoặc rương đặc biệt trên các màn ngắn)*.
- **Toàn bộ cây Tiến Hóa & Hợp Nhất (18 công thức gốc):**

| # | Vũ khí gốc (Lv1–8) | Passive / Món ghép | Vũ khí Tiến Hóa / Hợp Nhất | Cơ chế đặc trưng |
|---:|---|---|---|---|
| 1 | **Whip** | Hollow Heart | **Bloody Tear** | Roi 2 phía + chí mạng + hút +8 HP |
| 2 | **Magic Wand** | Empty Tome | **Holy Wand** | Bắn liên thanh không độ trễ về quái gần nhất |
| 3 | **Knife** | Bracer | **Thousand Edge** | Xả luồng dao liên tục theo hướng di chuyển |
| 4 | **Axe** | Candelabrador | **Death Spiral** | Phóng vòng tròn lưỡi hái xuyên toàn bộ quái |
| 5 | **Cross** | Clover | **Heaven Sword** | Kiếm boomerang khổng lồ chí mạng cao |
| 6 | **King Bible** | Spellbinder | **Unholy Vespers** | Vòng sách quay vĩnh viễn không ngắt quanh người |
| 7 | **Fire Wand** | Spinach | **Hellfire** | Cầu lửa khổng lồ xuyên qua cả đàn quái |
| 8 | **Garlic** | Pummarola | **Soul Eater** | Vòng aura hút máu & tăng sát thương khi hồi máu |
| 9 | **Santa Water** | Attractorb | **La Borra** | Vũng nước thánh tự di chuyển theo người & phình to |
| 10 | **Runetracer** | Armor | **NO FUTURE** | Tia nảy tường phát nổ mỗi lần bật cạnh màn hình |
| 11 | **Lightning Ring** | Duplicator | **Thunder Loop** | Sét đánh 2 nhịp liên hoàn diện rộng |
| 12 | **Pentagram** | Crown | **Gorgeous Moon** | Xóa sạch màn hình & biến tất cả thành Ngọc XP + tự hút |
| 13 | **Gatti Amari** | Stone Mask | **Vicious Hunger** | Mắt năng lượng biến quái & ngọc thành Vàng |
| 14 | **Song of Mana** | Skull O'Maniac | **Mannajja** | Cột sóng dọc khổng lồ làm chậm quái |
| 15 | **Shadow Pinion** | Wings | **Valkyrie Turner** | Tia khoan khổng lồ kích hoạt khi dừng di chuyển |
| 16 | **Peachone + Ebony Wings** | *(Union 2 vũ khí Max)* | **Vandalier** | Hợp 2 chim thành 1 (giải phóng 1 ô vũ khí!) |
| 17 | **Phiera + Eight The Sparrow** | Tiragisú *(Union)* | **Phieraggi** | 4–8 tia laser xoay tròn theo số mạng hồi sinh |
| 18 | **Clock Lancet / Laurel** | Silver+Gold Ring / Metaglio L+R *(Max)* | **Infinite Corridor / Crimson Shroud** | Chia đôi máu quái (kể cả Red Death) / Giới hạn sát thương nhận tối đa 10 HP! |

### 3.5. Quy Luật Toán Học Cốt Lõi (Không Đoán Mò)
- **Sát thương:** `FinalDmg = BaseDmg × Might × (isCrit ? CritMult : 1.0)` (Armor quái/người trừ thẳng `Math.max(1, rawDmg - armor)`).
- **Hồi chiêu (Cooldown):** `EffectiveCD = Math.max(BaseCD * 0.1, BaseCD * (1 - CooldownReduction))` — **khóa cứng trần `-90%`**! Lên cấp vũ khí reset hồi chiêu & bắn ngay lập tức.
- **Đường cong XP lên cấp:**
  - `Level 1..19`: `XP = Level × 10 - 5`
  - `Level 20`: `XP = 195 + 600 = 795` *(bước nhảy tốc độ nhịp game)*
  - `Level 21..39`: `XP = Level × 13 - 6`
  - `Level 40`: `XP = 514 + 2400 = 2,914`
  - `Level 41+`: `XP = Level × 16 - 8`
- **Ngọc XP & Nén chống lag:** Xanh lam (`1–2 XP`) · Xanh lá (`10 XP`) · Đỏ (`100+ XP`, tự động gom toàn bộ XP từ các ngọc rơi quá giới hạn `250 viên` ngoài màn hình vào 1 viên Ngọc Đỏ duy nhất!).
- **Đèn đường (Light Sources) & Vật phẩm sàn:** Đuốc/nến xuất hiện ngẫu nhiên quanh bản đồ, đập vỡ rơi `Floor Chicken (+30 HP)`, `Gold Coin / Bag`, `Vacuum (Nam châm toàn map)`, `Rosary (Xóa quái màn hình)`, `Orologion (Đóng băng quái 10s)`, `Nduja Fritta (Phun lửa)`.
- **Rương Boss (1 / 3 / 5 món):**
  - Roll tuần tự `5 món (base 1% × Luck)` → `3 món (base 12% × Luck)` → `1 món`.
  - Màn hoạt cảnh rương mở ra, xoay tia sáng + thanh nhạc tăng dần (1 món ngắn · 3 món vừa · 5 món Penta nổ pháo hoa + đèn disco!), bấm `Esc`/`Space`/chạm để bỏ qua nhanh.
- **5 Màn Chính + 2 Màn Bonus & Wave 30 Phút:**
  - *1. Mad Forest* (rừng mở, 4 vật phẩm sàn, Quan Tài Pugnala)
  - *2. Inlaid Library* (hành lang ngang 2 chiều, Empty Tome + Stone Mask trên sàn, Quan Tài Giovanna)
  - *3. Dairy Plant* (nhà máy có tường/xe đẩy, Quan Tài Poppea)
  - *4. Gallo Tower* (tháp dọc 2 bên, Quan Tài Concetta)
  - *5. Cappella Magna* (thánh đường boss dồn dập, Quan Tài Zi'Assunta)
  - *Bonus:* *Moongolow* (15 phút, tất cả passive nằm trên sàn) & *The Bone Zone* (không có đồ hồi máu, cày Vàng cực mạnh).
  - **Phút 11:00 & 21:00:** Boss Arcana (nếu bật Arcanas). **Phút 30:00:** **Red Death** (`655,350 × PlayerLevel` HP) xuất hiện kết thúc màn (trừ khi bật Endless hoặc giết được bằng Infinite Corridor + Crimson Shroud).

---

## PHẦN 4. THIẾT KẾ CHẾ ĐỘ CO-OP ONLINE 2–4 NGƯỜI (CHUẨN GỐC + CLOUDFLARE FREE TIER)

### 4.1. Luật Co-op chuẩn 100% Vampire Survivors gốc
1. **Phòng chơi 2–4 người:** Tạo phòng sinh **Mã phòng 6 ký tự** + Copy Link mời (người vào đã có tài khoản `solo-vault/auth`). Mỗi người chọn **1 tướng khác nhau** (không trùng tướng trong cùng phòng).
2. **Giới hạn ô đồ tự động theo sĩ số:**
   - **1 người (Solo):** `6 Vũ khí / 6 Bị động`
   - **2 người:** `4 Vũ khí / 4 Bị động` mỗi người
   - **3 người:** `3 Vũ khí / 3 Bị động` mỗi người
   - **4 người:** `2 Vũ khí / 2 Bị động` mỗi người
   - Các ô bị khóa hiển thị **dấu gạch chéo đỏ/xám** rõ trên HUD y hệt bản gốc.
3. **Thanh XP dùng chung & Lên cấp luân phiên:**
   - Cả đội ăn chung 1 thanh XP trên đỉnh màn hình.
   - Mỗi lần đầy thanh XP, trận tạm dừng gọn và chuyển quyền chọn đồ tuần tự **`P1 → P2 → P3 → P4`** (người đến lượt chọn 1/3–4 thẻ; đồng đội nhìn thấy ngay *"Đang chờ Minh Anh chọn nâng cấp..."* kèm các thẻ người đó đang xem + đếm ngược 20s chống treo máy!).
4. **Hồi sinh Quan Tài (Coffin Revival):**
   - Người hết máu không Game Over ngay → biến thành **Quan Tài** có vòng tròn thanh hồi sinh tự đầy trong `15s` (tăng nhẹ mỗi lần gục). Đồng đội bảo vệ vùng xung quanh là sống lại với 50% HP + 2s bất tử. Chỉ thua khi **tất cả người chơi nằm quan tài cùng lúc**.
5. **Vật phẩm độc quyền Co-op — `Friendship Amulet`:**
   - Xuất hiện trong pool lên cấp & rương khi chơi Co-op: nhặt/chọn là **tất cả thành viên cùng tăng +1 cấp cho 1 vũ khí ngẫu nhiên**!
6. **Camera Co-op nâng cấp cho Online:**
   - Chủ phòng chọn ở Lobby: **`Khóa khung chung (Tether — Chuẩn bản gốc)`** hoặc **`Camera riêng (Free-Cam + mũi tên chỉ hướng đồng đội & Quan Tài — Tối ưu cho điện thoại)`**.

### 4.2. Kiến trúc Mạng Co-op 60 FPS (Không tốn phí Cloudflare)
- **Durable Object `VsCoopRoom` (`backend/src/vampire-survivors/coop-do.ts`):**
  - Chỉ làm 2 việc siêu nhẹ: (1) Quản lý Lobby Co-op (sẵn sàng, chọn tướng không trùng, chọn màn/modifier, bắt đầu trận) và (2) Chuyển tiếp (relay) gói tin WebSocket nhỏ giữa Host và 1–3 Guest.
- **Host-Authoritative 60 FPS + Client 60 FPS Interpolation:**
  - Máy **Host** chạy full engine 60 FPS cục bộ.
  - **Guest → Host:** Gửi gói input cực nhỏ `{ dx, dy, facing }` khi đổi hướng (hoặc heartbeat 10Hz) + lệnh `{ type: "pickLevelUp", index }`.
  - **Host → Guests:** Gửi **State Delta nén dạng mảng số gọn** ở **15–20 Hz** (vị trí/HP/coffin 4 người chơi, danh sách quái trong tầm nhìn `[id, typeId, x, y, hpRatio, flash]`, đạn active, ngọc/rương, XP/Timer/Pause owner).
  - **Máy Guest** nội suy vị trí mượt **60 FPS**, tự sinh số damage bay, hiệu ứng hạt & âm thanh cục bộ → cảm giác chơi mượt như offline mà băng thông cực thấp!
  - **Host Migration:** Host gửi full checkpoint nhẹ mỗi 5 giây; nếu Host rớt mạng quá 5 giây, `VsCoopRoom` tự phong Guest kế tiếp làm Host tiếp tục trận đấu!

---

## PHẦN 5. KIẾN TRÚC KỸ THUẬT 60 FPS & TỔ CHỨC FILE (`<= 260 DÒNG/FILE`)

### 5.1. Ngân sách hiệu năng (`Performance Budget`)
- **Mục tiêu:** Giữ ổn định **60 FPS** ở **1.000 quái + 300 đạn + 250 ngọc** trên laptop trung bình & iPhone.
- **4 trụ cột bắt buộc:**
  1. **Single Canvas 2D (`imageSmoothingEnabled = false`)** — Zero React re-render trong vòng lặp 60Hz (React chỉ render HUD tĩnh/Modal qua store throttle `10 Hz` hoặc sự kiện).
  2. **Zero-GC Object Pools (`engine/pool.ts`)** — Cấp phát sẵn mảng TypedArray/object cố định cho Enemies (1500), Projectiles (800), Gems (1200), Particles (400), FloatingDamage (300); không dùng `new` hay `.filter()` tạo rác mỗi frame!
  3. **Spatial Hash Grid (`engine/spatial-grid.ts`, `cellSize = 96px`)** — Tra cứu va chạm đạn–quái và đẩy tách quái $O(1)$ theo ô lưới.
  4. **Sprite Texture Atlas (`atlas.png`)** — Gom toàn bộ pixel sprite (tướng, quái, vũ khí, ngọc, đuốc, gạch nền) vào 1–2 ảnh PNG duy nhất để GPU trình duyệt vẽ siêu tốc.

### 5.2. Bản đồ file dự án chuẩn (nằm gọn trong `solo-vault/` chung với Balatro)
```text
backend/
  migrations/
    0006_vampire_survivors.sql          # Bảng D1 vs_profiles & vs_alternate_saves (FK -> solo_users)
  src/
    contracts/vampire-survivors.ts      # Kiểu Profile, Save, Co-op packets (npm run sync)
    solo-vault/
      index.ts                          # Gắn solo.route("/vs", vsRoutes) ngay sau middleware session(c)
      vampire-survivors/
        index.ts                        # API /api/solo/vs/{save, action, master}
        saves.ts                        # Đọc/ghi D1 (Gold, PowerUps, Unlocks, Bestiary, Master backup)
        coop-do.ts                      # Durable Object VsCoopRoomServer cho Co-op 2–4 người (< 220 dòng)
        vs-verify.test.ts               # 12 Golden Cases chuẩn rea-games (chạy headless 1/60s)
        vs-mutation.test.ts             # 3 Phép phá lỗi chủ đích (chứng minh verifier bắt lỗi thật)

frontend/src/
  main.tsx                              # Mở rộng regex thêm /vampire-survivors
  solo-vault/
    Gate.tsx                            # Map /vampire-survivors -> slug "vampire-survivors"
    premiumGames.ts                     # Đăng ký Vampire Survivors (Solo + Co-op) ngay dưới Balatro
    vampire-survivors/
      VampireSurvivorsApp.tsx           # Shell chính nhận { session: SoloSession } từ Gate.tsx
      data/
        catalog-weapons.ts              # Thông số Lv1–8 + 18 Evolutions/Unions (miễn giới hạn dòng)
        catalog-passives-powerups.ts    # 16+ Passives + 20 PowerUps + 22 Arcanas (miễn giới hạn dòng)
        catalog-characters.ts           # 22 Tướng gốc + chỉ số + nội tại + điều kiện mở (miễn giới hạn dòng)
        catalog-stages.ts               # 5 Màn chính + 2 Màn bonus + bảng Wave 0..30p + Quái (miễn giới hạn dòng)
      engine/                           # 100% Pure Headless TypeScript (0 DOM, 0 Date.now, injected RNG tape)
        types.ts, pool.ts, spatial-grid.ts, rng.ts
        step.ts                         # Đúng 9 pha trong 1 tick dt = 1/60s (theo vampire-survivors-GAME.md)
        stats.ts                        # Tính 16 chỉ số tổng hợp + Cooldown cap -90% + XP walls L20/L40
        weapons-core.ts, weapons-evo.ts # Hành vi bắn/quỹ đạo từng nhóm vũ khí & 18 tiến hóa
        enemies.ts, drops.ts, chest.ts  # Wave director, AI đuổi bám, Red Death, Đèn đường, Rương 1/3/5
      coop/
        coop-client.ts                  # WebSocket tới /api/solo/vs/coop/:code (token qua Sec-WebSocket-Protocol)
        coop-host.ts, coop-guest.ts     # Host-Authoritative 20Hz delta + Guest 60fps lerp + Host Migration
      render/
        atlas.ts                        # Cắt sprite từ Texture Atlas CC0 + fallback pixel sắc nét
        canvas-renderer.ts              # Single Canvas 2D (tile map vô tận, bóng chân, hit-flash, damage)
        effects-renderer.ts             # Vẽ roi, sét, vòng tỏi, nước thánh, laser, vòng hồi sinh Quan Tài
      audio/
        vs-audio.ts                     # WebAudio gothic chiptune BGM + pitch-ascending gem chime + chest 1/3/5
      ui/
        VsMainMenu.tsx, VsCharSelect.tsx, VsStageSelect.tsx, VsPowerUpShop.tsx
        VsHud.tsx, VsVirtualJoystick.tsx, VsLevelUpModal.tsx, VsChestModal.tsx
        VsPauseModal.tsx, VsResultModal.tsx, VsCompendiumModal.tsx
        VsCoopLobby.tsx, VsCoopHud.tsx
        vs-theme.css, vs-i18n.ts
```

---

## PHẦN 6. LỘ TRÌNH SẢN XUẤT 7 SPRINT & PHÂN CÔNG MODEL (`GPT-6.3 Astra` / `Gemini Neon`)

> **Kỷ luật PM bắt buộc:** Mỗi Sprint mở **1 `+ New Chat` mới**, kết thúc bằng **một bản chơi thử được thật** + `npm run check:fast` PASS 100% trước khi sang Sprint sau.

| Sprint | Mục tiêu & Sản phẩm bàn giao (Deliverable) | Model & Mức Thinking | Tiêu chí nghiệm thu (DoD) |
|---|---|---|---|
| **Sprint 0** *(Chuẩn bị)* | Cài 5 skill từ `awesome-gamedev-agent-skills`, tạo skill `matau-vampire-survivors-spec`, tải bộ sprite CC0 (`0x72`) đóng thành `atlas.png`, chốt bộ bảng số liệu Wiki & đủ frame YouTube tại `docs/references/vampire-survivors/`. | **MasBot làm giúp anh** *(hoặc trước khi chạy code)* | Đủ skill, đủ `atlas.png`, đủ bảng số liệu gốc không phải đoán mò. |
| **Sprint 1** *(Core Engine & Cloud Save)* | D1 migration `vs_profiles` + API `/api/solo/vs/save`; Contracts `vampire-survivors.ts`; Engine 60 FPS (`loop`, `pool`, `spatial-grid`, `stats`, XP curve, 8 vũ khí + 8 bị động + 8 tiến hóa đầu tiên, Wave *Mad Forest* 30p + Red Death, Chest 1/3/5) + **Test 10.000 tick headless**. | **GPT-6.3 Astra (`High`)** | `npm run check:fast` PASS; test chứng minh 0 NaN, PowerUp formula chuẩn 100%, Cooldown cap `-90%`, tiến hóa đúng sau phút 10. |
| **Sprint 2** *(Canvas 60 FPS, Game Feel & Audio)* | `canvas-renderer.ts` + `atlas.png` + map cuộn vô tận + hiệu ứng 8 vũ khí/tiến hóa + hit-flash + số damage + đèn đường/vật phẩm sàn + HUD trên đỉnh + PC WASD/Chuột + **Mobile Virtual Joystick** + WebAudio SFX (gem chime tăng tông + nhạc rương). | **Gemini Neon (`High`)** | Chơi thử trực tiếp màn *Mad Forest* mượt 60 FPS ở 500+ quái trên PC & Mobile, cảm giác đánh sướng tay. |
| **Sprint 3** *(Full Original UI Flow — Mốc M1 Playable Solo)* | Trọn bộ màn hình chuẩn gốc: **Main Menu**, **Char Select (8 tướng)**, **Stage Select (Hyper/Hurry/Endless)**, **PowerUp Shop (đủ 20 PowerUps + Refund 100%)**, **Level-Up (Reroll/Skip/Banish)**, **Treasure Chest 1/3/5 Slot-Machine**, **Pause (16 chỉ số + Grimoire + Map)**, **Result Screen**, đăng ký vào `premiumGames.ts`. | **Gemini Neon (`High`)** | **Chơi trọn vòng lặp Solo từ Sảnh Cao Cấp → mua PowerUp → chơi 15–30p → mở rương tiến hóa → lưu Vàng lên D1!** |
| **Sprint 4** *(100% Base Game Content)* | Nạp đủ **20+ Tướng gốc**, **18+ Vũ khí + 18 Evolutions + 2 Unions (`Vandalier`, `Phieraggi`) + `Infinite Corridor/Crimson Shroud`**, **5 Màn Chính + 2 Màn Bonus**, **22 Arcanas (`0–XXI`)**, **Limit Break**, **Collection / Bestiary / Unlocks**, và nút **Master Unlock** cho `OWNER`. | **GPT-6.3 Astra (`High`)** | Toàn bộ 18 công thức tiến hóa, 22 Arcanas và 7 màn đều có test xác nhận & chạy sạch trong game. |
| **Sprint 5** *(Online Co-op Backend & Netcode)* | Durable Object `VsCoopRoom` (gắn vào `wrangler.toml` + `index.ts`), xác thực token `solo-vault`, Host-Authoritative 20Hz Delta Sync + Client 60fps Interpolation, luật Co-op chuẩn gốc (`6/4/3/2`, XP chung luân phiên, Quan Tài, Friendship Amulet, Tether/Free-Cam, Host Migration). | **GPT-6.3 Astra (`High`)** | Test 2–4 client đồng thời không desync, ngắt kết nối Host tự chuyển Host mượt, chi phí DO tối ưu. |
| **Sprint 6** *(Co-op UI & Mobile Polish)* | Phòng chờ Co-op (Mã 6 ký tự, Copy link, chọn tướng không trùng, chọn màn & chế độ Camera), HUD Co-op (ô khóa gạch chéo, thanh máu đồng đội, mũi tên chỉ hướng đồng đội/Quan Tài, overlay lượt chọn nâng cấp đồng đội), tối ưu Mobile ngang & dọc. | **Gemini Neon (`High`)** | 2–4 người mở 2–4 tab/điện thoại chơi Co-op Online trọn ván mượt mà, dễ nhìn. |
| **Sprint 7** *(Stress Test & Final QA)* | Stress test 1.000 quái @ 60 FPS trên Chrome thật (Desktop `1440px` + iPhone `390px`), test Co-op 2 tab thật, rà soát 100% song ngữ `VI / EN`, xác nhận Balatro & 7 game bài không bị ảnh hưởng, chạy `npm run check:full` PASS 100%. | **GPT-6.3 Astra (`Medium` — nâng `High` nếu gặp bug netcode)** | 0 lỗi console, FPS ổn định, cloud save & Co-op sẵn sàng deploy Cloudflare Pages + Workers. |

---

## PHẦN 7. MA TRẬN QUẢN TRỊ RỦI RO (PM RISK REGISTER)

| Rủi ro chí mạng | Mức độ | Biện pháp khóa chặt từ thiết kế |
|---|---|---|
| **Tụt FPS khi 500–1.000 quái trên điện thoại** | Cao | 1 Canvas 2D duy nhất + Object Pool cố định + Spatial Hash Grid `96px` + nén Ngọc Đỏ khi > 250 ngọc. |
| **Vượt hạn mức Cloudflare Free Tier khi Co-op** | Cao | Không chạy physics trên Worker; Durable Object chỉ relay mảng delta nén `15–20 Hz` giữa Host và 1–3 Guest. |
| **Gãy CI vì file vượt quá 260 dòng** | Trung bình | Mọi bảng thông số lớn đặt tên `catalog-*.ts` (được miễn); tách engine theo chức năng `< 230 dòng/file`. |
| **AI chế lệch tên hoặc đoán mò công thức** | Cao | Cấm đọc `rea-games`; nạp sẵn bảng thông số Wiki + 10 frame YouTube ngay từ Sprint 0. |
| **Ảnh hưởng dữ liệu Balatro / 7 game bài** | Trung bình | Tách bảng D1 `vs_profiles` riêng và đặt toàn bộ code ở `vampire-survivors/`, không sửa `solo_saves`. |
| **Người mới không nhớ 18 công thức tiến hóa** | Thấp | Tích hợp sẵn **Grimoire (Bảng Tiến Hóa)** ngay trong màn Pause + hiện dấu mũi tên tiến hóa ngay trên thẻ Level-Up! |
