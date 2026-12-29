# BỘ 4 PROMPT ĐẠI TU VỎ WEB **MaTau Game** THEO CHUẨN `#08 FROSTED AURORA GLASS`

> **Tài nguyên đã nạp sẵn trong dự án `D:\Work\1VS_Majnh\matau-game`:**
> - Bộ skill chuẩn màu pixel: `.agents/skills/matau-aurora-glass-ui/SKILL.md`
> - Bộ đặc tả chi tiết & bảo toàn tính năng Admin mới nhất: `docs/AURORA_UI_REDESIGN_SPEC.md`
> - Đủ 11 ảnh mẫu chuẩn màu: `docs/references/aurora-ui/00_style_08_master_reference.jpg` + `01..10.png`
>
> **QUY TẮC CHẠY TIẾT KIỆM TOKEN & ĐÚNG MODEL:**
> - **Mỗi Prompt mở đúng 1 `+ New Chat` mới tinh** (không dồn chung 1 chat!).
> - Chỉ dùng **2 model** anh đã chọn: **GPT-6.3 Astra** (cho kiến trúc/luồng auth/route/test) và **Gemini Neon** (cho làm giao diện & đối chiếu ảnh mẫu). Mức thinking (`High` / `Medium`) đã ghi rõ ngay đầu mỗi Prompt.

---

## BẢNG CHỌN MODEL & MỨC THINKING NHANH

| Chặng | Nội dung | Model khuyến nghị | Mức Thinking | Khi nào cần nâng `High` |
|---|---|---|---|---|
| **AURORA-1** | Nền CSS Token `#08` + Shared Auth Modal + Header thống nhất + Route `/` ↔ `/solo` ↔ `/admin` + Sửa lỗi quyền `OWNER` | **GPT-6.3 Astra** | **`High`** *(bắt buộc)* | Luồng Auth/Route/Role `OWNER-ADMIN-PLAYER` nhạy cảm, để `High` cho chắc 100% không gãy |
| **AURORA-2** | Dựng chuẩn `#08` cho Sảnh Chính (`01`), Sảnh Cao Cấp (`02`), Modal Thông tin Game (`03`), Đăng nhập (`04`), Tạo phòng (`05`), Luật/Tour (`09`), Cài đặt & Mobile (`10`) | **Gemini Neon** | **`High`** *(bắt buộc)* | Cần đọc ảnh mẫu `00..05, 09, 10` và tinh chỉnh chính xác chất liệu kính mờ VisionOS |
| **AURORA-3** | Dựng chuẩn `#08` cho Phòng Chờ (`06`), Tổng kết & Sổ điểm (`07`) và Trang Admin mới nhất (`08`) | **Gemini Neon** | **`High`** *(bắt buộc)* | Nhiều component liên kết + phải bảo toàn 100% tính năng `OWNER/ADMIN` của `SoloAdminPanel` & `AdminLists` |
| **AURORA-4** | Kiểm thử thực tế trên trình duyệt Desktop + Mobile, rà soát `VI/EN`, Eco mode & chốt build | **GPT-6.3 Astra** | **`Medium`** *(tiết kiệm quota)* | Chỉ nâng lên **`High`** nếu phát hiện lỗi điều hướng/session khó tái hiện |

---

## PROMPT AURORA-1 — Nền Token `#08`, Header Thống Nhất, Đăng Nhập Tại Sảnh & Fix Quyền `OWNER/ADMIN`
- **Model:** **GPT-6.3 Astra** — mức **`High`** (`+ New Chat`)

```text
Hãy đọc kỹ theo đúng thứ tự:
1. `AGENTS.md`
2. `docs/AURORA_UI_REDESIGN_SPEC.md`
3. `.agents/skills/matau-aurora-glass-ui/SKILL.md` và `.agents/skills/matau-architecture-guard/SKILL.md` (KHÔNG áp dụng màu nút vàng của `matau-balatro-ui-i18n` lên vỏ web ngoài!).

NHIỆM VỤ CHẶNG 1 (KIẾN TRÚC, LUỒNG AUTH DÙNG CHUNG & NỀN CSS `#08` — KHÔNG SỬA LOGIC BÊN TRONG 7 GAME VÀ BALATRO):

1. **Tạo hệ Token & Utility kính mờ `#08 Frosted Aurora Glass` tại `frontend/src/styles/aurora-shell.css`:**
   - Khai báo đầy đủ các biến màu pixel chuẩn từ `.agents/skills/matau-aurora-glass-ui/SKILL.md` (`#101624`, dual-lobe aurora tím `#525588` + ngọc `#49AC90`, kính mờ VisionOS `blur(28px) saturate(165%)`, nút chính `#88F5CC` / `#91F8D3 → #73ECC4` chữ `#0C2524`, chế độ Eco khi `[data-low-motion="true"]`).
   - Cô lập selector rõ ràng trong `.aurora-shell` / `.aurora-modal` để **tuyệt đối không làm thay đổi màu sắc hay layout bên trong bàn chơi của 7 game multiplayer (`data-playing="true"`) và bên trong game Balatro (`/balatro`)**.

2. **Xây dựng Shared Auth Modal (`frontend/src/solo-vault/AuthModal.tsx`) dùng chung ngay trên Sảnh Chính & Sảnh Cao Cấp:**
   - Gói gọn luồng đăng nhập (`soloLogin`), xin cấp quyền (`soloRequestAccess`), xác thực email (`EmailGate`), quên mật khẩu (`ForgotPassword`) và đổi mật khẩu (`ChangePassword`) hiện có trong `frontend/src/solo-vault/` thành 1 modal kính mờ `#08` mở được ở BẤT KỲ đâu (không xóa hay làm gãy API auth hiện có!).
   - Hỗ trợ props `open`, `initialTab`, `onClose`, `onAuthenticated`.

3. **Thống nhất Floating Header (`frontend/src/components/aurora/AuroraHeader.tsx`) dùng chung cho `/` và `/solo`:**
   - Bố cục nổi bo góc `16px`: Trái `✦ MaTau Game`, Giữa thanh chuyển 2 sảnh `Sảnh Chính` (`/`) | `👑 Game Cao Cấp` (`/solo`), Phải gồm `Cách chơi`, `🇻🇳 VI / 🇬🇧 EN`, `⚙️`, và **cụm Tài khoản đọc trực tiếp từ `usePremiumAccess()`**:
     + Chưa đăng nhập: Nút mint `#88F5CC` **`🔑 Đăng nhập`** mở `AuthModal` ngay tại chỗ (bỏ hoàn toàn nút ổ khóa bé xíu `🔒` cũ).
     + Đã đăng nhập: Chip kính xanh ngọc hiện tên tài khoản + huy hiệu `OWNER` hoặc `ADMIN` (chú ý: kiểm tra `member.role !== "PLAYER"` để **cả `OWNER` lẫn `ADMIN`** đều thấy đường dẫn `/admin`, sửa luôn lỗi cũ ở `PremiumShelf.tsx` chỉ check `=== "ADMIN"`!). Bấm vào chip xổ menu: *Trang Quản Trị Admin* (nếu `OWNER`/`ADMIN`), *Đổi mật khẩu*, *Đăng xuất*.
   - Gắn `AuroraHeader` vào `TopHeaderBar.tsx` (khi ở Sảnh Chính — vẫn giữ `DebugQuad` nếu `?debug=1` và chế độ ẩn gọn khi đang trong bàn chơi `data-playing`).

4. **Mở khóa xem Sảnh Game Cao Cấp (`/solo`) không bị tường đăng nhập chặn + Thêm `PremiumGameInfoModal.tsx`:**
   - Cập nhật `frontend/src/solo-vault/premiumGames.ts` bổ sung metadata sạch (không hardcode dữ liệu giả sai sự thật): `modes` (`["solo"]`), `duration` (`{ vi, en }`), `longDescription` (`{ vi, en }`), và `previews` (dùng ảnh/asset hợp lệ có sẵn trong `frontend/public/` hoặc fallback minh họa sạch).
   - Tạo `frontend/src/solo-vault/PremiumGameInfoModal.tsx`: bấm vào 1 game ở Sảnh Cao Cấp chỉ mở modal hiện **ảnh preview + thông tin cơ bản + 1 hàng nút hành động** (`▶ Vào chơi ngay` nếu đã đăng nhập, hoặc `🔑 Đăng nhập để chơi` mở `AuthModal` nếu chưa đăng nhập — tuyệt đối không nhồi form đăng nhập vào từng game).
   - Cập nhật `frontend/src/solo-vault/Gate.tsx`:
     + Vào `/solo` khi chưa đăng nhập **vẫn hiển thị Sảnh Game Cao Cấp** dùng chung `AuroraHeader` trên nền `#08` (KHÔNG chặn bằng `BalatroCrtBackdrop` + `SoloGate` toàn màn hình nữa!).
     + Vào trực tiếp `/balatro` hoặc `/solo?game=<slug>`: nếu đã đăng nhập thì mở thẳng `<game.App>` (giữ nguyên 100% Balatro CRT); nếu chưa đăng nhập thì chuyển về `/solo` và tự động mở `AuthModal`.
     + `/admin` và `/solo/admin` vẫn vào thẳng `SoloAdminPanel` (chỉ kiểm tra nếu chưa đăng nhập thì mở `AuthModal` dạng admin).

5. **Kiểm tra nghiêm ngặt:**
   - Giữ mọi file `.ts`/`.tsx` mới/sửa `<= 260 dòng` (tách file nếu gần ngưỡng).
   - Chạy `npm run check:fast` đảm bảo `verify-structure`, `typecheck` và `test` PASS 100%.
```

---

## PROMPT AURORA-2 — Hoàn Thiện Giao Diện `#08` Chuẩn Từng Pixel Cho Sảnh Chính, Sảnh Cao Cấp, Tạo Phòng, Luật/Tour & Cài Đặt (Màn 01–05, 09, 10)
- **Model:** **Gemini Neon** — mức **`High`** (`+ New Chat`)

```text
Hãy đọc kỹ:
1. `AGENTS.md`, `docs/AURORA_UI_REDESIGN_SPEC.md`
2. `.agents/skills/matau-aurora-glass-ui/SKILL.md`, `.agents/skills/frontend-design/SKILL.md`, `.agents/skills/web-design-guidelines/SKILL.md`
3. Mở xem trực tiếp các ảnh mẫu chuẩn màu tại `docs/references/aurora-ui/`:
   - `00_style_08_master_reference.jpg`
   - `01_sanh_chinh.png`, `02_sanh_game_cao_cap.png`, `03_modal_thong_tin_game_cao_cap.png`, `04_modal_dang_nhap_tai_khoan.png`, `05_modal_tao_phong_nhanh.png`, `09_luat_nhanh_va_tour_4_buoc.png`, `10_cai_dat_ho_so_va_mobile.png`.

QUY TẮC KHÓA CỨNG:
- TUYỆT ĐỐI KHÔNG sửa bên trong 7 bàn chơi (`frontend/src/games-ui/**`) và bên trong game Balatro (`BalatroTable.tsx`, `SoloMenu.tsx`).
- Mọi file `.ts`/`.tsx` phải `<= 260 dòng`. Đủ song ngữ `VI / EN`, không hardcode chuỗi 1 ngôn ngữ.

Hãy tinh chỉnh hoàn hảo giao diện `#08 Frosted Aurora Glass` khớp 1:1 ảnh mẫu cho 7 màn hình sau:

1. **Sảnh Chính (`01_sanh_chinh.png` — `LobbyScreen.tsx`, `arcade.css`):**
   - Nền `#101624` + vầng cực quang kép Tím `#525588` (giữa-trái) & Ngọc `#49AC90` (giữa-phải).
   - Command Bar nổi bo `15px` bằng kính mờ VisionOS gồm đúng 1 hàng gọn: Ô tìm game + Cụm nhập mã phòng (`Vào →` + checkbox `Xem`/Khán giả) + Chip tên bàn chơi + Nút mint `#88F5CC` `＋ Tạo phòng`.
   - Bộ lọc rõ nghĩa (bỏ tab `"Game"` thừa): **`Tất cả`** · **`♠️ Bài Tây`** *(Sâm Lốc, Phỏm, Poker, Xì Rách)* · **`🎭 Boardgame`** *(Coup, Xếp Số Né Phạt, Bàn Tiệc Combo)*.
   - **Lưới 4 cột đều tăm tắp** (bỏ quy tắc `grid-column: span 2` làm phình thẻ Coup cũ, không tạo ô trống đứt nét thừa): giữ nguyên ảnh bìa thật `Cover.tsx` (`covers.webp`), phủ dải đáy kính mờ đục (`backdrop-filter: blur(18px)`) lên đáy thẻ với tên game sắc nét + chữ phụ `Chơi ngay →`.
   - Thanh **VIP Teaser Strip** dưới đáy có dải cực quang tím-ngọc chạy mềm bên trong kính mờ, mini preview Game Cao Cấp + nút mint `Mở Sảnh Cao Cấp →`.

2. **Sảnh Game Cao Cấp (`02_sanh_game_cao_cap.png` — `Gate.tsx`, `PremiumShelf.tsx`, `premium.css`) & Modal Thông Tin (`03_modal_thong_tin_game_cao_cap.png` — `PremiumGameInfoModal.tsx`):**
   - Đồng bộ 100% chất liệu `#08` với Sảnh Chính (chỉ thêm nhẹ ánh vàng champagne ở vầng cực quang góc trên).
   - Thanh trạng thái tài khoản 1 dòng (chưa đăng nhập hiện nút `🔑 Đăng nhập / Xin cấp quyền`; đã đăng nhập hiện tên tài khoản + nút `🛡️ Quản trị Admin` nếu là `OWNER`/`ADMIN`).
   - Lưới thẻ rộng 3 cột đồng đều, bấm vào thẻ mở `PremiumGameInfoModal` gọn gàng (3 ảnh preview bấm đổi ảnh lớn + mô tả cơ bản + nút vào chơi / đăng nhập).

3. **Modal Đăng nhập (`04`), Tạo phòng nhanh (`05` — tách thành `QuickLaunchModal.tsx` nếu `LobbyScreen.tsx` dài), Luật nhanh 10s + Tour 4 bước (`09` — `QuickRulesModal.tsx`, `OnboardingTour.tsx`), và Cài đặt + Hồ sơ bàn (`10` — `SettingsModal.tsx`, `SeatProfileModal.tsx`):**
   - Áp đồng nhất vỏ kính mờ `#08` (`modal-08`), nút mint `#88F5CC`, nút phụ kính mờ viền sáng, chữ dễ đọc tương phản cao.
   - Đảm bảo Responsive Mobile `390px` gọn đẹp như nửa phải ảnh `10_cai_dat_ho_so_va_mobile.png` (2 cột thẻ game trên Sảnh Chính, 1 cột thẻ rộng trên Sảnh Cao Cấp, Header & Command Bar không vỡ hay tràn ngang).

4. Chạy `npm run check:fast` đảm bảo PASS 100%.
```

---

## PROMPT AURORA-3 — Áp Vỏ `#08` Lên Phòng Chờ, Tổng Kết/Sổ Điểm & Trang Admin Mới Nhất `OWNER/ADMIN` (Màn 06, 07, 08)
- **Model:** **Gemini Neon** — mức **`High`** (`+ New Chat`)

```text
Hãy đọc kỹ:
1. `AGENTS.md`, `docs/AURORA_UI_REDESIGN_SPEC.md`
2. `.agents/skills/matau-aurora-glass-ui/SKILL.md`, `.agents/skills/frontend-design/SKILL.md`, `.agents/skills/web-design-guidelines/SKILL.md`
3. Đọc kỹ code HIỆN TẠI của `frontend/src/solo-vault/SoloAdminPanel.tsx`, `AdminLists.tsx`, `IssuedPassword.tsx`, `ChangePassword.tsx`, `admin.css` và `frontend/src/components/room-shell/{RoomShell.tsx, RoomLeftHud.tsx, LiveGameSwitcherBar.tsx, HostSettingsPanel.tsx, SettlementModal.tsx, TableBook.tsx}` để **KHÔNG LÀM MẤT BẤT KỲ TÍNH NĂNG MỚI NÀO**.
4. Mở xem trực tiếp 3 ảnh mẫu chuẩn màu tại `docs/references/aurora-ui/`:
   - `06_phong_cho_truoc_van.png`
   - `07_tong_ket_sau_van_va_so_diem.png`
   - `08_trang_quan_tri_admin.png`.

QUY TẮC KHÓA CỨNG:
- TUYỆT ĐỐI KHÔNG sửa giao diện hay logic bên trong khi ván đang chơi (`data-playing="true"` của 7 game multiplayer và `/balatro`).
- Mọi file `.ts`/`.tsx` `<= 260 dòng`. Đủ song ngữ `VI / EN`.

Hãy hoàn thiện giao diện `#08 Frosted Aurora Glass` cho 3 khu vực sau:

1. **Phòng Chờ Trước Ván (`06_phong_cho_truoc_van.png` — chỉ khi `isWaiting / data-lobby`):**
   - Áp vỏ kính mờ `#08` cho thanh điều khiển phòng (`RoomGuardBar`, `RemoteGuideBanner` có mã phòng + copy link), thanh **Đổi game trực tiếp (`LiveGameSwitcherBar`)**, bảng ghế & nút thêm Bot (`RoomLeftHud` / waiting stage), khung duyệt **`RejoinApprovalBox`** (nhấn viền vàng champagne nhẹ nổi bật) và bảng **`HostSettingsPanel`** (giữ nguyên hộp gợi ý chuẩn theo sĩ số + nút `▶ Bắt đầu ván` màu mint `#88F5CC`).
   - Lưu ý: khi chuyển sang `playing = true`, bàn chơi của từng game vẫn giữ nguyên nền & theme riêng của trò đó!

2. **Bảng Tổng Kết Sau Ván & Sổ Ghi Điểm (`07_tong_ket_sau_van_va_so_diem.png`):**
   - Áp vỏ kính mờ `#08` cho `SettlementModal.tsx`, `TableBook.tsx` và `book.css`: khối vinh danh Top 1 phủ ánh cực quang ngọc-tím, danh sách cộng/trừ điểm rõ ràng, nút lấy thêm vốn (Top-up) & nút chia ván mới `#88F5CC`.

3. **Trang Quản Trị Admin (`/admin` — `08_trang_quan_tri_admin.png`):**
   - Gắn `AuroraHeader` (trạng thái đang ở khu Quản trị / Cao cấp) + nền `#08` (bỏ nền tối cũ `solo-panel`/`vault-admin` của Balatro ở `/admin`).
   - Thêm hàng **4 thẻ KPI kính mờ** tính trực tiếp từ dữ liệu `queue` sẵn có (Staff `OWNER/ADMIN`, Yêu cầu chờ duyệt, Player đang hoạt động, Player đang khóa) — KHÔNG cần sửa backend!
   - **BẢO TOÀN 100% TOÀN BỘ TÍNH NĂNG ADMIN HIỆN CÓ:**
     + Vai trò `OWNER` / `ADMIN` / `PLAYER` (`viewerRole === "OWNER"`).
     + Form **Tạo tài khoản nhanh (`Quick create`)** với `username`, `email`, chọn `role` (chỉ cho `OWNER`), xác nhận `window.confirm`, hộp mật khẩu 1 lần **`IssuedPassword`** & thông báo `error`/`notice`.
     + Nút **Đổi mật khẩu (`ChangePassword` compact)**, Làm mới (`reload`), Đăng xuất (`onSignOut`).
     + Trọn bộ `AdminLists.tsx`: khối **Owner & Admin** (`Thu hồi quyền` cho `OWNER`), khối **Chờ duyệt** (`Duyệt` / `Từ chối`), khối **Player** có **ô tìm kiếm tên/email + lọc trạng thái (`Tất cả / Hoạt động / Đã khóa`)** và đủ nút `Cấp quyền Admin` (`OWNER`), `Cấp lại mật khẩu`, `Khóa / Mở khóa`, `Xóa` (`OWNER`).

4. Chạy `npm run check:fast` đảm bảo PASS 100%.
```

---

## PROMPT AURORA-4 — Kiểm Thử Trình Duyệt Thật (Desktop 1440px + Mobile 390px) & Tinh Chỉnh Cuối
- **Model:** **GPT-6.3 Astra** — mức **`Medium`** *(chỉ nâng lên `High` nếu phát hiện lỗi auth/session khó)* (`+ New Chat`)

```text
Hãy đọc `AGENTS.md`, `docs/AURORA_UI_REDESIGN_SPEC.md` và `.agents/skills/matau-aurora-glass-ui/SKILL.md`.

Thực hiện kiểm thử tổng thể cho toàn bộ vỏ web `#08 Frosted Aurora Glass`:
1. Chạy `npm run check:full` (`sync`, `verify`, `typecheck`, `test:quiet`) và sửa sạch mọi cảnh báo/lỗi (nếu có).
2. Khởi chạy `backend` + `frontend` cục bộ và kiểm tra trực tiếp trên trình duyệt thật ở cả **Desktop (`1440×900`)** lẫn **Mobile (`390×844`)** cho toàn bộ 10 màn hình:
   - `/` (chưa đăng nhập → bấm `🔑 Đăng nhập` trên Header → đăng nhập thành công → hiện chip tài khoản đúng role `OWNER`/`ADMIN`/`PLAYER`).
   - `/` ↔ `/solo` chuyển mượt, đổi ngôn ngữ `VI ↔ EN` không sót chữ cứng, bật/tắt chế độ `Eco (lowMotion)` hoạt động ổn định.
   - Bấm vào game ở `/solo` chỉ hiện `PremiumGameInfoModal` (ảnh + thông tin cơ bản + nút Chơi/Đăng nhập); bấm `Vào chơi ngay` vào `/balatro` xác nhận giao diện & CRT Balatro hoạt động nguyên vẹn.
   - Bấm vào 1 game ở `/` → mở `QuickLaunchModal` → tạo phòng chơi / tập với Bot → kiểm tra Phòng Chờ, đổi game trực tiếp, Luật nhanh 10s, Cài đặt, và vào bàn xác nhận phong cách riêng của từng game không bị ảnh hưởng.
   - Vào `/admin` xác nhận đủ 4 KPI + Form Tạo nhanh + Danh sách Staff/Chờ duyệt/Player + Tìm kiếm & Lọc hoạt động đầy đủ, 0 lỗi console.
3. Chốt sạch mọi chỉnh sửa nhỏ (nếu phát hiện lệch màu/lệch khoảng cách so với `docs/references/aurora-ui/01..10.png`) và chạy lại `npm run check:fast` PASS 100% trước khi tổng kết.
```
