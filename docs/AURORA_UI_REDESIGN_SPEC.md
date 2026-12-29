# ĐẶC TẢ KIẾN TRÚC & GIAO DIỆN TOÀN BỘ VỎ WEB **MaTau Game** (`#08 Frosted Aurora Glass`)

> **Trạng thái:** Đã chốt thiết kế 10/10 màn hình mẫu tại `docs/references/aurora-ui/` và bộ skill màu tại `.agents/skills/matau-aurora-glass-ui/SKILL.md`.
> **Nguyên tắc khóa cứng (`HARD SCOPE`):**
> - **CHỈ ĐẠI TU VỎ WEB NGOÀI GAME:** Header, Sảnh Chính (`/`), Sảnh Game Cao Cấp (`/solo`), Phòng Chờ (`RoomShell` khi `WAITING`), Bảng Tổng Kết & Sổ Điểm (`SettlementModal`, `TableBook`), Trang Quản Trị Admin (`/admin`), và toàn bộ Modal dùng chung (Đăng nhập/Xin cấp quyền/Quên MK/Đổi MK, Thông tin Game Cao Cấp, Tạo phòng nhanh, Luật 10s, Tour 4 bước, Cài đặt & Hồ sơ bàn).
> - **TUYỆT ĐỐI KHÔNG ĐỤNG BÊN TRONG GAME:** Không sửa giao diện/logic bên trong 7 bàn chơi (`frontend/src/games-ui/**`, `backend/src/games/**`) và không sửa bàn chơi Balatro (`BalatroTable.tsx`, `SoloMenu.tsx`, `BalatroCrtBackdrop.tsx` khi đang ở `/balatro`). Mỗi game giữ nguyên phong cách riêng.
> - **TUYỆT ĐỐI BẢO TOÀN `<= 260 dòng/file`:** Mọi file `.ts`/`.tsx` mới hoặc sửa phải tuân thủ `scripts/verify-structure.mjs` (chia nhỏ component/CSS module thay vì dồn 1 file dài).

---

## 1. HỆ MÀU & CHẤT LIỆU KÍNH MỜ `#08 FROSTED AURORA GLASS` (ĐO PIXEL CHÍNH XÁC)

Mọi thông số đo trực tiếp từ ảnh mẫu chuẩn `docs/references/aurora-ui/00_style_08_master_reference.jpg` và khóa trong `.agents/skills/matau-aurora-glass-ui/SKILL.md`:

| Vai trò | Giá trị chuẩn | Ghi chú quan trọng |
|---|---|---|
| Nền sâu (Base Canvas) | `#101624` → `#0C121E` | Xanh đêm lạnh sâu, **không** dùng xanh biển đục |
| Vầng cực quang Tím (Center-Left) | `rgba(98, 92, 184, 0.44)` (`#525588`) | Tỏa sau vùng giữa-trái phía sau thanh kính |
| Vầng cực quang Ngọc (Center-Right) | `rgba(73, 198, 158, 0.42)` (`#49AC90`) | Tỏa sau nửa phải Command Bar & dãy thẻ game |
| Thanh kính mờ nổi (Header / Command Bar) | `linear-gradient(100deg, rgba(145,166,196,.18), rgba(148,178,204,.21) 58%, rgba(108,186,170,.24))` + `blur(28px) saturate(165%)` | **Thanh nổi bo góc `16px`** (có khoảng thở 2 mép), viền trắng `rgba(255,255,255,.24)`, lóe sáng mép trên `inset 0 1px 0 rgba(255,255,255,.38)` |
| Dải đáy kính mờ thẻ game | `linear-gradient(180deg, rgba(66,80,98,.56), rgba(56,70,88,.78))` + `blur(18px)` | Phủ trực tiếp lên phần đáy ảnh bìa, **không** tách hộp đen dưới ảnh |
| Nút chính (CTA Mint) | `linear-gradient(180deg, #91F8D3, #73ECC4)` (`#88F5CC`), chữ `#0C2524` | Có ánh tỏa nhẹ `0 0 22px rgba(136,245,204,.38)` |
| Thanh VIP đáy có cực quang nội bộ | Lớp `::before` chứa dải tím `rgba(154,126,255,.46)` → ngọc `rgba(122,245,208,.42)` blur `18px` | Chạy mềm bên trong kính mờ, hiện mini-thumb các Game Cao Cấp |
| Chế độ Eco (`lowMotion`) | Giảm `blur` xuống `8px` hoặc nền mờ tĩnh `rgba(38,48,64,.92)` | Đảm bảo mượt 60fps trên máy yếu / điện thoại |

---

## 2. KIẾN TRÚC LUỒNG ĐĂNG NHẬP, SẢNH & ADMIN (ĐỐI CHIẾU CODE THỰC TẾ)

### A. Đăng nhập ngay trên Header Sảnh Chính (Không bắt bấm vào từng game!)
- **Trước đây:** Nút ổ khóa bé xíu `🔒` ở góc phải `TopHeaderBar.tsx` nhảy sang `/solo` và bị tường `SoloGate` chặn toàn màn hình.
- **Mới:**
  1. Cả `/` và `/solo` dùng chung **1 Floating Header** (`AuroraHeader.tsx` thay thế vỏ cũ của `TopHeaderBar` ở Sảnh & `sea-nav` ở `/solo`):
     - Trái: Logo `✦ MaTau Game`
     - Giữa: Bộ chuyển 2 sảnh `Sảnh Chính | 👑 Game Cao Cấp` (link mượt `/` ↔ `/solo`)
     - Phải: `📖 Cách chơi` · `🇻🇳 VI / 🇬🇧 EN` · `⚙️` · **Cụm Tài Khoản**:
       - Chưa đăng nhập → Nút mint `#88F5CC` **`🔑 Đăng nhập`** mở **`AuthModal.tsx`** ngay tại chỗ (giữ nguyên 100% logic `soloLogin`, `soloRequestAccess`, `EmailGate`, `ForgotPassword`, `usePremiumAccess`).
       - Đã đăng nhập → Chip kính xanh ngọc **`👑 <username>`** (kèm huy hiệu `OWNER` hoặc `ADMIN` nếu `member.role !== "PLAYER"` — sửa luôn bug cũ ở `PremiumShelf.tsx` chỉ check `=== "ADMIN"` bỏ sót `OWNER`!). Bấm vào chip xổ menu: *Trang Quản Trị (`/admin`, chỉ hiện cho `OWNER`/`ADMIN`)*, *Đổi mật khẩu (`ChangePassword`)*, *Đăng xuất (`signOut`)*.

### B. Sảnh Game Cao Cấp (`/solo`) & Modal Thông Tin Cơ Bản
- `/solo` **KHÔNG** bị tường đăng nhập che kín nữa: ai vào `/solo` cũng xem được danh sách Game Cao Cấp trong khung `#08 Frosted Aurora Glass` đồng bộ 100% với Sảnh Chính.
- **Ấn vào bất kỳ game cao cấp nào** → mở **`PremiumGameInfoModal.tsx`**:
  - Chỉ hiển thị: Ảnh bìa lớn + **3 ảnh gameplay preview** (bấm chuyển được), tên game, nhãn chế độ (`Solo` / `Solo + Co-op 2–4`), thời lượng, mô tả ngắn `VI/EN`.
  - Đúng 1 hàng nút hành động ở đáy:
    - Đã đăng nhập (`access.member`) → Nút **`▶ Vào chơi ngay`** (vào `/balatro` hoặc `/solo?game=<slug>`).
    - Chưa đăng nhập → Nút **`🔑 Đăng nhập để chơi`** (đóng modal thông tin và mở `AuthModal` ngay tại chỗ; đăng nhập xong tự động quay lại sẵn sàng chơi!).
- **Deep-link trực tiếp `/balatro` hoặc `/solo?game=<slug>`:** Nếu đã đăng nhập → vào thẳng game (giữ nguyên 100% giao diện & shader Balatro riêng); nếu chưa đăng nhập → chuyển về `/solo` và tự mở `AuthModal`.

### C. Bảo Toàn 100% Trang Quản Trị Admin Mới Nhất (`/admin`)
Qua đọc trực tiếp `SoloAdminPanel.tsx` & `AdminLists.tsx`, bản redesign `#08` **bắt buộc giữ đủ 100% các tính năng mới nhất sau (chỉ thay áo kính mờ `#08`, cấm xóa hay làm gãy logic):**
1. **Phân quyền 3 cấp (`OWNER` · `ADMIN` · `PLAYER`):**
   - Cả `OWNER` và `ADMIN` đều vào được `/admin`; `PLAYER` thấy thẻ báo chỉ dành cho quản trị viên.
   - `OWNER` (`queue.viewerRole === "OWNER"`) giữ nguyên toàn quyền: chọn vai trò `PLAYER / ADMIN` khi tạo nhanh, `Promote to Admin`, `Revoke Admin (demote)`, và `Delete` vĩnh viễn.
2. **Đủ 4 khối chức năng trên giao diện `#08`:**
   - **Header Admin:** Vai trò (`OWNER`/`ADMIN`) + username, nút về Thư viện (`/solo`), Sảnh chính (`/`), nút **Đổi mật khẩu (`ChangePassword` compact)**, Làm mới (`reload`), Đăng xuất (`onSignOut`).
   - **Hàng KPI kính mờ tóm tắt (tính trực tiếp từ `queue` có sẵn — không cần sửa backend!):** Tổng Staff (`queue.staff.length`), Chờ duyệt (`queue.requests.length`), Player hoạt động (`ACTIVE`), Player đang khóa (`BANNED`).
   - **Form Tạo Tài Khoản Nhanh (`Quick create`):** `username`, `email`, select `role` (chỉ hiện với `OWNER`), nút `+ Tạo và cấp mật khẩu` + hiển thị hộp **`IssuedPassword`** (mật khẩu 1 lần & trạng thái gửi mail) và thông báo `error`/`notice`.
   - **Danh sách quản lý (`AdminLists`):** Khối **Owner & Admin** (có nút `Thu hồi quyền` cho `OWNER`), khối **Chờ duyệt** (`Duyệt` / `Từ chối` + hiện email & ghi chú), và khối **Player** có **ô tìm kiếm tên/email + lọc trạng thái (`Tất cả / Hoạt động / Đã khóa`)** kèm đủ nút `Cấp quyền Admin` (`OWNER`), `Cấp lại mật khẩu`, `Khóa / Mở khóa`, `Xóa` (`OWNER`) với xác nhận `window.confirm`.

---

## 3. BẢN ĐỒ 10 MÀN HÌNH MẪU ↔ FILE THỰC TẾ TRONG `frontend/src/`

| # | Ảnh mẫu (`docs/references/aurora-ui/`) | Các file chính cần cập nhật |
|---|---|---|
| 01 | `01_sanh_chinh.png` | `styles/aurora-shell.css` (mới), `components/balatro-ui/TopHeaderBar.tsx`, `components/lobby/LobbyScreen.tsx`, `components/lobby/arcade.css` |
| 02 | `02_sanh_game_cao_cap.png` | `solo-vault/Gate.tsx`, `solo-vault/PremiumShelf.tsx`, `solo-vault/premium.css`, `solo-vault/premiumGames.ts` |
| 03 | `03_modal_thong_tin_game_cao_cap.png` | `solo-vault/PremiumGameInfoModal.tsx` (mới) + thêm `previews`, `duration`, `modes` vào `premiumGames.ts` |
| 04 | `04_modal_dang_nhap_tai_khoan.png` | `solo-vault/AuthModal.tsx` (mới, tái sử dụng `SoloGate` logic + `EmailGate` + `ForgotPassword` + `ChangePassword`) |
| 05 | `05_modal_tao_phong_nhanh.png` | Modal tạo phòng nhanh trong `LobbyScreen.tsx` (tách thành `components/lobby/QuickLaunchModal.tsx` để giữ `< 260 dòng`) |
| 06 | `06_phong_cho_truoc_van.png` | `RoomShell.tsx` (khi `data-lobby`), `RoomLeftHud.tsx`, `RoomGuardBar.tsx`, `RemoteGuideBanner.tsx`, `LiveGameSwitcherBar.tsx`, `HostSettingsPanel.tsx`, `RejoinApprovalBox.tsx` |
| 07 | `07_tong_ket_sau_van_va_so_diem.png` | `SettlementModal.tsx`, `TableBook.tsx`, `book.css` |
| 08 | `08_trang_quan_tri_admin.png` | `solo-vault/SoloAdminPanel.tsx`, `solo-vault/AdminLists.tsx`, `solo-vault/admin.css`, `solo-vault/IssuedPassword.tsx`, `solo-vault/ChangePassword.tsx` |
| 09 | `09_luat_nhanh_va_tour_4_buoc.png` | `QuickRulesModal.tsx`, `OnboardingTour.tsx` |
| 10 | `10_cai_dat_ho_so_va_mobile.png` | `SettingsModal.tsx`, `SeatProfileModal.tsx`, responsive CSS `<= 900px` & `390px` trong `aurora-shell.css` |
