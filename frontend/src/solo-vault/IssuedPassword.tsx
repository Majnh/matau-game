import { useState } from "react";
import { Copy, Eye, EyeOff, KeyRound } from "lucide-react";
import type { SoloLocale } from "./i18n/solo-i18n";

export function IssuedPassword({ username, password, mailed, lang, onDismiss }: {
  username: string;
  password: string;
  mailed: boolean;
  lang: SoloLocale;
  onDismiss: () => void;
}) {
  const [copied, setCopied] = useState<boolean>();
  const [visible, setVisible] = useState(false);
  const vi = lang === "vi";
  const visibilityLabel = visible
    ? (vi ? "Ẩn mật khẩu tạm" : "Hide temporary password")
    : (vi ? "Hiện mật khẩu tạm" : "Show temporary password");

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="admin-issued">
      <div className="min-w-0 space-y-1 text-xs">
        <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#F6DC94]">
          <KeyRound size={15} aria-hidden="true" />
          {vi ? `Đã cấp mật khẩu cho ${username}.` : `Password issued for ${username}.`}
        </p>
        <p className="text-[#F4F8FC]/85">
          {mailed
            ? (vi ? "Đã gửi email tới người chơi." : "Email sent to the player.")
            : (vi ? "Chưa gửi được email. Hãy sao chép để gửi cho người chơi." : "Email could not be sent. Copy the password to share it with the player.")}
        </p>
        {copied !== undefined && (
          <p role="status" className="font-bold text-[#88F5CC]">
            {copied
              ? (vi ? "Đã sao chép mật khẩu." : "Password copied.")
              : (vi ? "Không thể sao chép. Hãy thử lại." : "Could not copy. Try again.")}
          </p>
        )}
        {visible && (
          <code className="mt-1.5 inline-block break-all rounded-lg border border-white/20 bg-[#0c121e]/70 px-2.5 py-1.5 font-mono-num text-sm font-bold text-[#88F5CC]">
            {password}
          </code>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visibilityLabel}
          aria-pressed={visible}
          title={visibilityLabel}
          className="glass-btn admin-btn-sm px-2.5"
        >
          {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
        <button type="button" onClick={() => void copyPassword()} className="mint-cta admin-btn-sm">
          <Copy size={14} aria-hidden="true" />
          {vi ? "Sao chép mật khẩu" : "Copy password"}
        </button>
        <button type="button" onClick={onDismiss} className="glass-btn admin-btn-sm">
          {vi ? "Đóng" : "Dismiss"}
        </button>
      </div>
    </div>
  );
}
