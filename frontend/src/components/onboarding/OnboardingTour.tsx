import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useI18n, useUiPrefs } from "../../i18n/use-i18n";
import { AuroraDialog } from "../aurora/AuroraDialog";

const STEPS = [
  {
    viTitle: "Bước 1 · Sảnh Chính",
    viBody: "Chọn 7 game bài & boardgame 3–8 người chơi miễn phí ngay trên trình duyệt.",
    enTitle: "Step 1 · Main Lobby",
    enBody: "Pick from 7 card & boardgames for 3–8 players free right in your browser.",
  },
  {
    viTitle: "Bước 2 · Mời bạn 1 chạm",
    viBody: "Tạo phòng, gửi link hoặc nhập mã phòng để vào bàn (hoặc Tập chơi với Bot AI).",
    enTitle: "Step 2 · 1-Tap Invite",
    enBody: "Create a room, share the code/link with friends, or practice with Bot AI.",
  },
  {
    viTitle: "Bước 3 · Đổi game tại phòng",
    viBody: "Chủ phòng đổi trò chơi & chỉnh luật ngay tại phòng chờ mà không cần lập phòng mới.",
    enTitle: "Step 3 · Live Game Switch",
    enBody: "The host can switch games and tweak rules right in the waiting room.",
  },
  {
    viTitle: "Bước 4 · Sảnh Game Cao Cấp",
    viBody: "Đăng nhập 1 lần ở góc trên phải để mở khóa Balatro & đồng bộ tiến độ đa thiết bị.",
    enTitle: "Step 4 · Premium VIP Lobby",
    enBody: "Sign in once at the top right to unlock Balatro & sync progress across devices.",
  },
] as const;

/**
 * First-time 4-Step Interactive Onboarding Tour (`matau_onboarded_v1` in localStorage).
 * Includes prominent permanent Skip from Step 1; once skipped or finished,
 * persists permanently and never auto-opens again (re-openable via Header / Settings).
 */
export function OnboardingTour() {
  const tourOpen = useUiPrefs((s) => s.tourOpen);
  const dismissTourPermanently = useUiPrefs((s) => s.dismissTourPermanently);
  const { locale, setLocale, t } = useI18n();
  const [stepIdx, setStepIdx] = useState(0);
  const vi = locale === "vi";

  useEffect(() => {
    if (tourOpen) setStepIdx(0);
  }, [tourOpen]);

  useEffect(() => {
    if (!tourOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" && stepIdx < STEPS.length - 1) setStepIdx((i) => i + 1);
      if (e.key === "ArrowLeft" && stepIdx > 0) setStepIdx((i) => i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tourOpen, stepIdx]);

  if (!tourOpen) return null;

  const isLast = stepIdx === STEPS.length - 1;
  const title = vi ? "✨ Tour Hướng Dẫn Lần Đầu (4 Bước)" : "✨ First-Time Quick Tour (4 Steps)";

  return (
    <AuroraDialog title={title} wide onClose={dismissTourPermanently}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="aurora-pill">
          {vi ? "Nhớ nút Bỏ qua" : "Remembers Skip"}
        </span>
        <button
          type="button"
          className="glass-btn !min-h-8 !px-3 !py-1 !text-xs"
          onClick={() => setLocale(vi ? "en" : "vi")}
        >
          {vi ? "🇻🇳 VI ⇄ EN" : "🇬🇧 EN ⇄ VI"}
        </button>
      </div>

      <p className="aurora-intro !mb-3">
        {vi
          ? "Hiện đúng 1 lần duy nhất cho người mới vào MaTau Game, bấm Bỏ qua sẽ lưu vĩnh viễn:"
          : "Shown once for new players on MaTau Game; clicking Skip saves permanently:"}
      </p>

      <div className="aurora-step-list">
        {STEPS.map((step, idx) => (
          <button
            key={step.enTitle}
            type="button"
            className="aurora-step-card"
            data-active={idx === stepIdx}
            onClick={() => setStepIdx(idx)}
          >
            <strong>{vi ? step.viTitle : step.enTitle}</strong>
            <span>{vi ? step.viBody : step.enBody}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button type="button" className="glass-btn w-full" onClick={dismissTourPermanently}>
          {vi ? "Bỏ qua vĩnh viễn" : "Skip forever"}
        </button>
        <button
          type="button"
          className="mint-cta w-full"
          onClick={() => {
            if (isLast) dismissTourPermanently();
            else setStepIdx((i) => i + 1);
          }}
        >
          {isLast
            ? t("startPlaying")
            : vi
            ? `Tiếp theo (${stepIdx + 1}/4)`
            : `Next (${stepIdx + 1}/4)`}
          <ArrowRight size={15} />
        </button>
      </div>
    </AuroraDialog>
  );
}
