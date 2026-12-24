import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { SoloLocale } from "./i18n/solo-i18n";

export function IssuedPassword({ username, password, mailed, lang, onDismiss }: {
  username: string;
  password: string;
  mailed: boolean;
  lang: SoloLocale;
  onDismiss: () => void;
}) {
  const [result, setResult] = useState("");
  const [visible, setVisible] = useState(false);
  const vi = lang === "vi";
  const visibilityLabel = visible
    ? (vi ? "Ẩn mật khẩu tạm" : "Hide temporary password")
    : (vi ? "Hiện mật khẩu tạm" : "Show temporary password");

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(password);
      setResult(vi ? "Đã sao chép mật khẩu." : "Password copied.");
    } catch {
      setResult(vi ? "Không thể sao chép. Hãy thử lại." : "Could not copy. Try again.");
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#FFD600] bg-amber-950/60 p-3.5">
      <div className="text-xs font-bold text-amber-200">
        <p>{vi ? `Đã cấp mật khẩu cho ${username}.` : `Password issued for ${username}.`}</p>
        <p>{mailed
          ? (vi ? "Đã gửi email tới người chơi." : "Email sent to the player.")
          : (vi ? "Chưa gửi được email. Hãy sao chép để gửi cho người chơi." : "Email could not be sent. Copy the password to share it with the player.")}</p>
        <p role="status">{result}</p>
        {visible && <code className="mt-1 block break-all text-sm text-white">{password}</code>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setVisible(!visible)} aria-label={visibilityLabel} aria-pressed={visible}
          title={visibilityLabel} className="solo-btn solo-btn-slate px-3 py-2">
          {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
        <button type="button" onClick={() => void copyPassword()} className="solo-btn solo-btn-orange px-4 py-2 text-xs">
          {vi ? "Sao chép mật khẩu" : "Copy password"}
        </button>
        <button type="button" onClick={onDismiss} className="solo-btn solo-btn-slate px-4 py-2 text-xs">
          {vi ? "Đóng" : "Dismiss"}
        </button>
      </div>
    </div>
  );
}
