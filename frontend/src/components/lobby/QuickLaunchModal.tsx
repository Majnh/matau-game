import { BookOpen, Bot, Users } from "lucide-react";
import { BUY_IN_AMOUNTS, vnd } from "../../contracts/playing";
import type { GameManifest } from "../../contracts";
import { useI18n } from "../../i18n/use-i18n";
import { AuroraDialog } from "../aurora/AuroraDialog";
import { Cover } from "./Cover";

const CARD_SLUGS = new Set(["sam-loc", "phom", "poker", "xi-rach"]);

interface QuickLaunchModalProps {
  game: GameManifest;
  catalog: readonly GameManifest[];
  buyIn: number;
  backendOnline: boolean;
  onSelectGame: (game: GameManifest) => void;
  onChangeBuyIn: (amount: number) => void;
  onEnter: (practice: boolean) => void;
  onOpenRules: (game: GameManifest) => void;
  onClose: () => void;
}

export function QuickLaunchModal({
  game,
  catalog,
  buyIn,
  backendOnline,
  onSelectGame,
  onChangeBuyIn,
  onEnter,
  onOpenRules,
  onClose,
}: QuickLaunchModalProps) {
  const { locale, pick } = useI18n();
  const vi = locale === "vi";
  const isCard = Boolean(game.pointTable || CARD_SLUGS.has(game.slug));
  const categoryLabel = isCard
    ? (vi ? "♠️ BÀI TÂY" : "♠️ PLAYING CARDS")
    : (vi ? "🎭 BOARDGAME" : "🎭 BOARDGAME");
  const summaryParts = [...new Set([pick(game.tagline), pick(game.quickRules?.[0])].filter(Boolean))];

  return (
    <AuroraDialog title={pick(game.title)} flush onClose={onClose}>
      <div className="arc-launch-modal">
        <div className="arc-launch-hero">
          <Cover slug={game.slug} />
          <div className="arc-launch-banner glass-footer">
            <div className="arc-launch-meta">
              <span className="aurora-pill" data-mint="true">
                {categoryLabel} · {game.minPlayers}–{game.maxPlayers} {vi ? "NGƯỜI" : "PLAYERS"}
              </span>
              {catalog.length > 1 && (
                <select
                  className="arc-choice"
                  aria-label={vi ? "Đổi trò chơi" : "Switch game"}
                  value={game.slug}
                  onChange={(e) => {
                    const next = catalog.find((g) => g.slug === e.target.value);
                    if (next) onSelectGame(next);
                  }}
                >
                  {catalog.map((g) => (
                    <option key={g.slug} value={g.slug}>
                      {pick(g.title)}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <h3>{pick(game.title)}</h3>
          </div>
        </div>

        <div className="arc-launch-body">
          {summaryParts.length > 0 && (
            <p className="arc-launch-desc">{summaryParts.join(" · ")}</p>
          )}

          {game.pointTable && (
            <fieldset className="arc-stack-group">
              <legend>
                {vi ? "CHỌN TIỀN VỐN VÀO BÀN:" : "STARTING TABLE STACK:"}
              </legend>
              <div className="arc-stack-chips">
                {BUY_IN_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className="aurora-chip-btn"
                    aria-pressed={buyIn === amt}
                    onClick={() => onChangeBuyIn(amt)}
                  >
                    {vnd(amt)}
                    {amt === 100 && (vi ? " (Khuyên dùng)" : " (Recommended)")}
                  </button>
                ))}
              </div>
              <p className="arc-stack-note">
                {vi
                  ? `Mỗi người nhận ${vnd(buyIn)} tiền vốn (1 ăn 1). Mọi lượt lấy thêm được ghi rõ trên Sổ bàn.`
                  : `Each player starts with ${vnd(buyIn)} chips (1:1). Extra top-ups are logged in the Table Ledger.`}
              </p>
            </fieldset>
          )}

          <div className="arc-launch-actions">
            <button
              type="button"
              disabled={!backendOnline}
              className="mint-cta"
              onClick={() => onEnter(false)}
              data-create
            >
              <Users size={17} />
              {vi ? "Tạo phòng chơi với bạn" : "Create room with friends"}
            </button>
            <button
              type="button"
              disabled={!backendOnline}
              className="glass-btn"
              onClick={() => onEnter(true)}
              data-practice
            >
              <Bot size={17} />
              {vi ? "Tập chơi với Bot AI" : "Practice with Bot AI"}
            </button>
          </div>

          <button
            type="button"
            className="arc-rules-link"
            onClick={() => onOpenRules(game)}
          >
            <BookOpen size={15} />
            {vi ? "Xem luật nhanh 10 giây trước khi chơi" : "View 10-second quick rules"}
          </button>
        </div>
      </div>
    </AuroraDialog>
  );
}
