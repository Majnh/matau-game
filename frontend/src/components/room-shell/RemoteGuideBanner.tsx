import { useAuroraAlert } from "../aurora/AuroraAlert";
import { useState, type ReactNode } from "react";
import { ArrowLeft, BookOpen, Check, Link2, Users } from "lucide-react";
import { useI18n } from "../../i18n/use-i18n";

interface RemoteGuideBannerProps {
  roomCode: string;
  seatCount: number;
  minPlayers: number;
  onOpenRules: () => void;
  onLeave?: () => void;
  controls?: ReactNode;
}

export function RemoteGuideBanner({
  roomCode,
  seatCount,
  controls,
  onOpenRules,
  onLeave,
}: RemoteGuideBannerProps) {
  const { locale } = useI18n();
  const vi = locale === "vi";
  const { showAlert, dialog } = useAuroraAlert();
  const [copied, setCopied] = useState(false);

  const invite = async () => {
    const url = new URL(location.href);
    url.searchParams.delete("debug");
    url.searchParams.set("room", roomCode);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showAlert({
        title: vi ? "Liên kết phòng" : "Room link",
        message: vi ? "Không thể tự sao chép. Hãy sao chép liên kết bên dưới để mời bạn."
          : "Automatic copying failed. Copy the link below to invite friends.",
        value: url.toString(),
      });
    }
  };

  return (
    <div className="arc-invite">
      {dialog}
      <div className="arc-invite-group">
        {onLeave ? (
          <button type="button" onClick={onLeave}>
            <ArrowLeft size={14} aria-hidden="true" />
            {vi ? "Về Sảnh" : "Lobby"}
          </button>
        ) : null}
        <span className="arc-invite-code">
          <span>{vi ? "Mã phòng:" : "Room:"}</span>
          <strong translate="no">{roomCode}</strong>
        </span>
        <button type="button" onClick={() => void invite()}>
          {copied ? <Check size={14} className="text-[#88F5CC]" aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />}
          {copied ? (vi ? "Đã chép" : "Copied") : (vi ? "Chép liên kết" : "Copy invite link")}
        </button>
      </div>

      {controls}
      <div className="arc-invite-group">
        <span className="arc-invite-code">
          <Users size={13} className="text-[#88F5CC]" aria-hidden="true" />
          <span>{seatCount} {vi ? "người" : seatCount === 1 ? "player" : "players"}</span>
        </span>
        <button type="button" onClick={onOpenRules}>
          <BookOpen size={14} aria-hidden="true" />
          {vi ? "Luật nhanh 10s" : "10s Rules"}
        </button>
      </div>
    </div>
  );
}
