import { Crown, KeyRound, Play } from "lucide-react";
import { Cover } from "../components/lobby/Cover";
import { useI18n } from "../i18n/use-i18n";
import { premiumGames, premiumLink, type PremiumGame } from "./premiumGames";
import { usePremiumAccess } from "./store/usePremiumAccess";
import "../components/lobby/arcade.css";

export function PremiumShelf({ access, games = premiumGames, lobby }: {
  access: ReturnType<typeof usePremiumAccess>;
  games?: PremiumGame[];
  lobby?: boolean;
}) {
  const { locale } = useI18n();
  const vi = locale === "vi";
  const { member, pending, failed, retry, signOut } = access;
  return (
    <section className="arc-vip-section" aria-label={vi ? "Game cao cấp" : "Premium games"}>
      <div className="arc-vip-head">
        <span className="arc-vip-badge"><Crown size={16}/>{vi ? "Game cao cấp" : "Premium games"}</span>
        {member ? (
          <div className="flex flex-wrap items-center gap-3 text-sm text-amber-100">
            {lobby && <a className="arc-vip-admin" href="/solo">{vi ? "Vào sảnh cao cấp" : "Premium lobby"}</a>}
            <strong className="break-all">{member.username}</strong>
            {member.role !== "PLAYER" && <a href="/admin" className="arc-vip-admin">{vi ? "Quản trị" : "Admin"}</a>}
            <button onClick={signOut} className="cursor-pointer underline">{vi ? "Đăng xuất" : "Sign out"}</button>
          </div>
        ) : <span className="text-sm text-amber-100">{vi ? "Một tài khoản cho mọi game cao cấp" : "One account for all premium games"}</span>}
      </div>
      {pending ? <div role="status" className="text-white">
        {failed ? <button onClick={retry}>{vi ? "Không thể xác minh tài khoản. Thử lại" : "Couldn’t verify account. Retry"}</button>
          : vi ? "Đang kiểm tra tài khoản…" : "Checking account…"}
      </div> : (member ? games : games.slice(0, 1)).map(game => (
        <article key={game.slug} className="arc-vip-card">
          <Cover slug={game.slug}/>
          <div>
            <h2 className="font-display text-2xl font-black text-[#ffe699] sm:text-3xl">{game.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-200">{game.description[locale]}</p>
          </div>
          <div className="arc-vip-actions">
            <a className="arc-vip-play" href={member ? premiumLink(game.slug) : "/solo"}>
              {member ? <><Play size={17}/>{vi ? "Chơi ngay" : "Play now"}</>
                : <><KeyRound size={17}/>{vi ? "Đăng nhập" : "Sign in"}</>}
            </a>
          </div>
        </article>
      ))}
    </section>
  );
}

export function LobbyPremium({ games }: { games: PremiumGame[] }) {
  const access = usePremiumAccess();
  return <PremiumShelf lobby games={games} access={access}/>;
}
