import { useState } from "react";
import { Clock, Globe, Play } from "lucide-react";
import { AuroraDialog } from "../components/aurora/AuroraDialog";
import { useI18n } from "../i18n/use-i18n";
import { AuthModal } from "./AuthModal";
import { sheetSliceStyle } from "./cards/sprites";
import { premiumLink, type PremiumGame, type PremiumPreview } from "./premiumGames";
import { usePremiumAccess } from "./store/usePremiumAccess";

const jokerCards = [[2, 0], [1, 0], [0, 0], [4, 0], [6, 0]] as const;
const deckBacks = [[0, 0], [0, 2], [1, 2], [2, 2], [3, 2]] as const;

export function Preview({ preview }: { preview: PremiumPreview }) {
  const { locale } = useI18n();
  const { illustration, image, label } = preview;
  const jokers = illustration === "jokers";
  const cards = jokers ? jokerCards : deckBacks;
  return (
    <span className="premium-preview" data-art={illustration} role="img" aria-label={label[locale]}>
      {!illustration ? (
        <img src={image} alt="" />
      ) : (
        cards.map(([x, y], i) => (
          <i key={i} style={sheetSliceStyle(image, jokers ? 10 : 7, jokers ? 16 : 5, x, y)} />
        ))
      )}
    </span>
  );
}

export function PremiumGameInfoModal({ game, onClose }: { game: PremiumGame; onClose: () => void }) {
  const { locale, t } = useI18n();
  const vi = locale === "vi";
  const { member, pending, failed, retry } = usePremiumAccess();
  const [selected, select] = useState(0);
  const [login, setLogin] = useState(false);

  if (login && !member) {
    return <AuthModal open onClose={onClose} onAuthenticated={() => setLogin(false)} />;
  }

  const modeBadge = game.modes.includes("coop")
    ? (vi ? "👑 GAME CAO CẤP · SOLO + CO-OP" : "👑 PREMIUM · SOLO + CO-OP")
    : (vi ? "👑 GAME CAO CẤP · SOLO" : "👑 PREMIUM · SOLO");

  return (
    <AuroraDialog title={game.title} wide flush onClose={onClose}>
      <div className="premium-hero-stage">
        <Preview preview={game.previews[selected] ?? game.previews[0]} />
      </div>
      <div className="premium-info">
        <div className="premium-thumbs">
          {game.previews.map((preview, index) => (
            <button
              key={preview.image}
              type="button"
              aria-label={preview.label[locale]}
              aria-pressed={selected === index}
              onClick={() => select(index)}
            >
              <Preview preview={preview} />
            </button>
          ))}
        </div>

        <div className="premium-badges">
          <b className="aurora-pill" data-mint="true">{modeBadge}</b>
          <span className="aurora-pill">
            <Clock size={12} />
            {game.duration[locale]}
          </span>
          <span className="aurora-pill">
            <Globe size={12} />
            {vi ? "Song ngữ VI / EN" : "VI / EN"}
          </span>
        </div>

        <h3>{game.title}</h3>
        <p className="premium-long-desc">{game.longDescription[locale]}</p>

        <div className="premium-actions">
          {member ? (
            <a className="mint-cta" href={premiumLink(game.slug)}>
              <Play size={16} fill="currentColor" />
              {vi ? "Vào chơi ngay" : "Play now"}
            </a>
          ) : pending ? (
            <button type="button" className="glass-btn" disabled={!failed} onClick={retry}>
              {failed ? (vi ? "Thử lại" : "Retry") : "…"}
            </button>
          ) : (
            <button type="button" className="mint-cta" onClick={() => setLogin(true)}>
              🔑 {vi ? "Đăng nhập để chơi" : "Sign in to play"}
            </button>
          )}
          <button type="button" className="glass-btn" onClick={onClose}>
            {t("close")}
          </button>
        </div>
      </div>
    </AuroraDialog>
  );
}
