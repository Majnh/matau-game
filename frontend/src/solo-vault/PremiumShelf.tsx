import { useState } from "react";
import { ArrowRight, Shield } from "lucide-react";
import { useI18n } from "../i18n/use-i18n";
import { AuthModal } from "./AuthModal";
import { premiumGames, type PremiumGame } from "./premiumGames";
import { PremiumGameInfoModal, Preview } from "./PremiumGameInfoModal";
import { usePremiumAccess } from "./store/usePremiumAccess";
import "./premium.css";

export function PremiumShelf() {
  const { locale } = useI18n();
  const vi = locale === "vi";
  const { member, pending } = usePremiumAccess();
  const [filter, setFilter] = useState<"all" | "solo" | "coop">("all");
  const [authOpen, setAuthOpen] = useState(false);

  const modes = [
    ["all", vi ? "Tất cả" : "All"],
    ["solo", vi ? "🎯 Chơi đơn (Solo)" : "🎯 Solo"],
    ["coop", vi ? "👥 Có Co-op Online" : "👥 Co-op Online"],
  ] as const;

  const games = premiumGames.filter((game) => filter === "all" || game.modes.includes(filter));

  return (
    <section className="premium-library">
      <div className="premium-heading glass-bar">
        <div className="premium-heading-copy">
          <h1>👑 {vi ? "Sảnh Game Cao Cấp" : "Premium VIP Lobby"}</h1>
          <p>
            {member ? (
              vi ? (
                <>
                  ✓ Tài khoản <b translate="no">{member.username}</b> đã kích hoạt · Bấm vào từng game để xem ảnh &amp; thông tin cơ bản trước khi vào chơi.
                </>
              ) : (
                <>
                  ✓ Account <b translate="no">{member.username}</b> active · Click any game to preview screenshots &amp; info before playing.
                </>
              )
            ) : vi ? (
              "Xem trước ảnh & thông tin cơ bản — Đăng nhập 1 lần để mở khóa toàn bộ Game Cao Cấp."
            ) : (
              "Preview screenshots & game details — Sign in once to unlock all Premium games."
            )}
          </p>
        </div>

        <div className="premium-heading-cta">
          {member ? (
            (member.role === "OWNER" || member.role === "ADMIN") ? (
              <a className="glass-btn" href="/admin">
                <Shield size={16} />
                {vi ? "Quản trị Admin" : "Admin Panel"}
              </a>
            ) : (
              <span className="aurora-pill" data-mint="true">
                ✓ <span translate="no">{member.username}</span>
              </span>
            )
          ) : !pending ? (
            <button type="button" className="mint-cta" onClick={() => setAuthOpen(true)}>
              🔑 {vi ? "Đăng nhập / Xin cấp quyền" : "Sign in / Request access"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="premium-filter-bar">
        <div className="premium-filters">
          {modes.map(([mode, label]) => {
            const count = premiumGames.filter((game) => mode === "all" || game.modes.includes(mode)).length;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={filter === mode}
                disabled={!count}
                onClick={() => setFilter(mode)}
              >
                {label}
                {mode === "all" ? ` (${count})` : ""}
              </button>
            );
          })}
        </div>
        <p className="premium-sync-hint">
          {vi ? "Tiến độ & mở khóa tự động đồng bộ đa thiết bị" : "Progress & unlocks sync across devices"}
        </p>
      </div>

      <div className="premium-grid">
        {games.map((game) => (
          <GameCard key={game.slug} game={game} />
        ))}
      </div>

      <AuthModal open={authOpen && !member} onClose={() => setAuthOpen(false)} />
    </section>
  );
}

function GameCard({ game, mini = false }: { game: PremiumGame; mini?: boolean }) {
  const { locale } = useI18n();
  const vi = locale === "vi";
  const [selected, select] = useState(false);
  const hasCoop = game.modes.includes("coop");
  const modePill = hasCoop
    ? (vi ? "SOLO + CO-OP 2–4" : "SOLO + CO-OP 2–4")
    : (vi ? "SOLO · SẴN SÀNG" : "SOLO · READY");

  return (
    <>
      <button
        type="button"
        className={mini ? "premium-mini" : "premium-card"}
        onClick={() => select(true)}
        aria-haspopup="dialog"
      >
        <div className="premium-card-media">
          <Preview preview={game.previews[0]} />
          {!mini && (
            <>
              <span className="premium-badge-tl">👑 {vi ? "Cao cấp" : "Premium"}</span>
              <span className="premium-badge-tr">
                {hasCoop ? (vi ? "👥 1–4 người" : "👥 1–4P") : "🎯 Solo"}
              </span>
            </>
          )}
        </div>
        {mini ? (
          <span className="premium-mini-title">{game.title}</span>
        ) : (
          <span className="glass-footer">
            <strong>{game.title}</strong>
            <span className="premium-card-desc">{game.description[locale]}</span>
            <span className="premium-detail">
              <b>{modePill}</b>
              <span className="premium-more">
                {vi ? "Xem thông tin →" : "View info →"}
              </span>
            </span>
          </span>
        )}
      </button>
      {selected && <PremiumGameInfoModal game={game} onClose={() => select(false)} />}
    </>
  );
}

export function LobbyPremium({ games }: { games: PremiumGame[] }) {
  const { locale } = useI18n();
  const { member, pending } = usePremiumAccess();
  const vi = locale === "vi";
  return (
    <section className="premium-strip glass-bar">
      <div className="premium-strip-lead">
        <strong>
          👑 {vi ? "Sảnh Game Cao Cấp — Solo & Co-op Online" : "Premium VIP Lobby — Solo & Co-op Online"}
        </strong>
        {!pending && (
          <span className="aurora-pill" data-mint={!!member}>
            {member
              ? (vi ? "Đã mở khóa Game Cao Cấp" : "Premium games unlocked")
              : (vi ? "Đăng nhập 1 lần ngay góc trên phải" : "Sign in once at top right")}
          </span>
        )}
      </div>
      <div className="premium-strip-games">
        {games.map((game) => (
          <GameCard mini key={game.slug} game={game} />
        ))}
      </div>
      <a className="mint-cta premium-strip-cta" href="/solo">
        {vi ? "Mở Sảnh Cao Cấp" : "Open Premium Lobby"} <ArrowRight size={16} />
      </a>
    </section>
  );
}
