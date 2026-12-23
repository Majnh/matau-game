# MaTau Game backend

Từ thư mục cha, chạy `npm run dev:backend` để mở Worker ở cổng 8787.
Dùng `backend/.dev.vars.example` làm mẫu cho `backend/.dev.vars`.
Đặt `ENVIRONMENT=development`, `ALLOWED_ORIGINS=http://localhost:5173`.
Chạy `npm --prefix backend run db:migrate:local` để tạo bảng D1 cục bộ.
Khi triển khai cần thay `database_id` trong Wrangler, cấu hình secret
`TURNSTILE_SECRET_KEY`, cho phép đúng origin và áp migration D1.

## Kết nối

- `GET /api/health` trả trạng thái Worker. `GET /api/games` trả manifest đã đăng ký.
- Mã phòng gồm 4–16 chữ cái ASCII hoặc chữ số, không phân biệt hoa thường.
  Phòng riêng được tạo theo mã khi người chơi đầu tiên vào. Dùng mã đủ dài và khó đoán.
- Gửi token Turnstile mới với action `join_room` qua danh sách subprotocol
  mỗi lần mở socket. Worker kiểm tra Origin, Siteverify và chọn `matau`.
  Khóa thử nghiệm chỉ được dùng trong development.
- Tạo `guestToken` bằng `crypto.randomUUID()` phía trình duyệt và giữ kín.
  Giữ nguyên token khi kết nối lại. Không đưa token vào URL hoặc log.

```ts
const socket = new WebSocket(wsBase + "/rooms/" + roomCode, ["matau", "ts." + turnstileToken]);
socket.onopen = () => socket.send(JSON.stringify({
  type: "join", guestToken, displayName, avatarId, spectator: false
}));
```

Các gói JSON tuân theo `RoomCommand` và `RoomEvent` trong `src/contracts/index.ts`.
Sau khi sửa contracts, chạy `npm run sync` từ thư mục cha.
Phòng phát `state` riêng cho từng kết nối. Chỉ host thấy danh sách yêu cầu.
Kết nối chờ duyệt nhận `pending`. Host gửi `review` kèm `requestId` và
`decision` là `seat`, `spectator` hoặc `reject`. Ghế cũ đã có người thì
duyệt về ghế đó bị từ chối. `kick` cho phép xin lại, `ban` chặn cả token và IP.
Mất mạng dưới 45 giây giữ ghế. `leave` bỏ qua khoảng chờ này.

Trong `WAITING`, host chọn `select`, ghi đè từng khóa bằng `settings`
và dùng `recommend` để bỏ mọi ghi đè. Host gửi `start` khi đủ ghế kết nối.
Trong ván, mỗi `action` phải có `matchId`. Lần hết giờ đầu bot xử lý một lượt.
Hai lần liên tiếp bot nắm quyền đến hết ván. Sau `SETTLEMENT`, host gửi
`waiting` để mở lại sảnh. Điểm phiên giữ nguyên khi đổi game.

## Thêm plugin

Sao chép sáu tệp `src/games/_template/` vào đúng họ game, đổi slug, khai báo
luật, cấu hình, view và bot. Thêm plugin vào `createGameRegistry([...])`
trong `src/core/game-registry.ts`. Registry phát hành có [Lật Mặt](../docs/game-briefs/lat-mat.md),
[Xếp Số](../docs/game-briefs/xep-so.md) và [Bàn Tiệc Combo](../docs/game-briefs/ban-tiec-combo.md).
Dùng kiểu trong `src/contracts/games.ts` làm dữ liệu `action`, kèm `turn` từ view mới nhất.
Mỗi ván cộng điểm phiên bằng số ghế trừ thứ hạng cộng một, đồng hạng cùng điểm.
Mỗi sĩ số hỗ trợ cần một preset. `turnSeconds` là thời gian lượt, mặc định 30 giây.

- State phải lưu được bằng structured clone. Với từng bộ bài, dùng
  `new FiniteDeck(cards, seed, deckId)` với deckId riêng trong ván.
  Lưu `deck.snapshot()` trong state riêng và khôi phục bằng `FiniteDeck.restore(snapshot)`.
- Chỉ trả các trường được phép trong hai hàm view. Khai báo
  `getForbiddenTokensForViewer` cho mọi lá hoặc vai bí mật. Khán giả nhận
  `gameView: null` nếu thiếu hàm này hoặc phát hiện token ẩn.
- Plugin trả kết quả qua `settleMatch`. Lõi kiểm tra điểm, bổ sung metadata
  và lưu báo cáo theo khóa duy nhất `match_id`.
- Kiểm chứng bằng SHA-256 trên chuỗi hex UTF-8 của `revealedSeed` rồi so
  với `publicSeedHash` đã nhận đầu ván. Tái hiện lượt chia cần cùng thứ tự
  bộ bài ban đầu, deckId và chuỗi thao tác. D1 lưu báo cáo, không lưu nhật ký lượt.

Chạy `npm run check:fast` từ thư mục cha để đồng bộ, kiểm tra kiến trúc,
kiểu dữ liệu và test. Bộ test dùng workerd, D1 cục bộ và Siteverify mô phỏng.