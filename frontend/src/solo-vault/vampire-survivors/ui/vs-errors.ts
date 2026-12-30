import type { VsLang } from "./vs-i18n";

const messages: Record<string, [string, string]> = {
  SESSION_EXPIRED: ["Phiên đã hết hạn. Hãy đăng nhập lại.", "Session expired. Sign in again."],
  CONNECTION_CLOSED: ["Đã mất kết nối phòng. Hãy vào lại.", "Disconnected. Please rejoin the room."],
  INVALID_ACTION: ["Thao tác không hợp lệ.", "Invalid action."],
  "Insufficient gold": ["Không đủ vàng.", "Insufficient gold."],
  "Rank limit": ["Đã đạt cấp tối đa.", "Maximum rank reached."],
  Unavailable: ["Hiện chưa mở khóa.", "Currently unavailable."],
  "Seal unavailable": ["Không thể phong ấn vật phẩm này.", "Cannot seal this item."],
  "Locked modifier": ["Chế độ chưa mở khóa.", "Mode locked."],
  "Reload save": ["Hãy tải lại tiến độ.", "Please reload your save."],
};

export function vsError(message: string, lang: VsLang) {
  const translated = Object.hasOwn(messages, message) && messages[message];
  if (translated) return translated[lang === "vi" ? 0 : 1];
  return lang === "vi" ? "Không thể hoàn tất. Vui lòng thử lại." : "Could not complete the request. Please try again.";
}
