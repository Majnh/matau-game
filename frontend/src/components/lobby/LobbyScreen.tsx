import { BUY_IN_AMOUNTS, vnd } from "../../contracts/playing";
import { useEffect, useState } from "react";
import { ArrowRight, Bot, Club, Crown, Gamepad2, KeyRound, LayoutGrid, Lock, Pencil, Play, Search, ShieldCheck, Spade, Users, X } from "lucide-react";
import type { GameManifest, RoomProfile } from "../../contracts";
import { ENV } from "../../config/env";
import { useI18n } from "../../i18n/use-i18n";
import { getAvatarPreset } from "../../themes/master-theme";
import { generateRoomCode } from "../../utils/crypto-id";
import { SeatProfileModal } from "../room-shell/SeatProfileModal";
import { QuickRulesModal } from "../room-shell/QuickRulesModal";
import { Cover } from "./Cover";
import "./arcade.css";

interface Props {
  catalog: readonly GameManifest[];
  liveSlugs: ReadonlySet<string>;
  backendOnline: boolean;
  profile: RoomProfile;
  onChangeProfile: (profile: RoomProfile) => void;
  onEnterRoom: (room: { roomCode: string; initialSlug: string; practice?: boolean; unit?: number; spectator?: boolean }) => void;
}

const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]/g, "");
const category = (g: GameManifest) => (g.pointTable ? 3 : g.slug === "lat-mat" ? 1 : 2);
const order = ["lat-mat", "sam-loc", "phom", "poker", "xi-rach", "xep-so", "ban-tiec-combo"];

export function LobbyScreen({ catalog, backendOnline, profile, onChangeProfile, onEnterRoom }: Props) {
  const { locale, pick, t } = useI18n();
  const vi = locale === "vi";
  const [name, edit] = useState(false);
  const [query, search] = useState("");
  const [tab, setTab] = useState(0);
  const [game, open] = useState<GameManifest | null>(null);
  const [rulesGame, openRules] = useState<GameManifest | null>(null);
  const [buyIn, setBuyIn] = useState<number>(100);
  const [code, setCode] = useState("");
  const [spectator, watch] = useState(false);
  const avatar = getAvatarPreset(profile.avatarId);
  const tabs = [
    vi ? "Tất cả" : "All",
    "Boardgame",
    vi ? "Game" : "Games",
    vi ? "Tú lơ khơ" : "Playing cards",
    ...(ENV.SOLO_ENABLED ? [vi ? "Game Cao Cấp" : "Premium VIP"] : []),
  ];
  const icons = [LayoutGrid, Club, Gamepad2, Spade, Crown];
  const showBalatroVip = ENV.SOLO_ENABLED && (
    tab === 4 ||
    (tab === 0 &&
      fold("balatro solo vault game cao cap vip joker poker roguelike tai khoan").includes(fold(query))));

  const filtered =
    tab === 4
      ? []
      : catalog
          .filter((g) => {
            const aliases = g.slug === "xi-rach" ? "xi dach blackjack" : g.slug === "phom" ? "ta la" : g.slug === "poker" ? "texas holdem" : g.slug;
            return (!tab || category(g) === tab) && fold([g.title.vi, g.title.en, g.slug, aliases, tabs[category(g)]].join(" ")).includes(fold(query));
          })
          .sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));

  useEffect(() => {
    if (!game) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") open(null); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [game]);

  const enter = (practice: boolean) =>
    game &&
    onEnterRoom({
      roomCode: generateRoomCode(),
      initialSlug: game.slug,
      unit: game.pointTable ? buyIn : undefined,
      practice,
    });

  return (
    <div className="arc-lobby">
      <div className="arc-profile-line">
        <button className="arc-profile" onClick={() => edit(true)}>
          <span style={{ background: avatar.bgHex }}>{avatar.emoji}</span>
          <b>{profile.displayName}</b>
          <Pencil size={14} />
        </button>
        <button className="arc-create" onClick={() => { setBuyIn(100); open(filtered[0] ?? catalog[0]!); }}>
          ＋ {vi ? "Tạo phòng" : "Create room"}
        </button>
      </div>

      <div className="arc-toolbar">
        <label className="arc-search">
          <Search size={20} />
          <input
            type="search"
            placeholder={vi ? "Tìm game…" : "Search games…"}
            value={query}
            onChange={(e) => { search(e.target.value); setTab(0); }}
          />
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (code.length >= 4) onEnterRoom({ initialSlug: "lat-mat", roomCode: code, spectator });
          }}
        >
          <input
            value={code}
            placeholder={vi ? "Mã phòng" : "Room code"}
            aria-label={vi ? "Mã phòng" : "Room code"}
            maxLength={10}
            inputMode="numeric"
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
          />
          <button disabled={code.length < 4}>
            {vi ? "Vào phòng" : "Join"} <ArrowRight size={16} />
          </button>
          <label>
            <input type="checkbox" checked={spectator} onChange={(e) => watch(e.target.checked)} />
            {vi ? "Khán giả" : "Watch"}
          </label>
        </form>
      </div>

      <nav className="arc-tabs">
        {tabs.map((label, i) => {
          const Icon = icons[i]!;
          return (
            <button key={i} aria-pressed={tab === i} onClick={() => { setTab(i); search(""); }}>
              <Icon size={16} />
              {label}
            </button>
          );
        })}
      </nav>

      {filtered.length > 0 && (
        <div className="arc-shelf">
          {filtered.map((g) => (
            <button key={g.slug} data-title={g.slug} className="arc-box" onClick={() => { setBuyIn(100); open(g); }}>
              <Cover slug={g.slug} />
              <span className="arc-count"><Users size={13} />{g.minPlayers}–{g.maxPlayers}</span>
              <strong>{pick(g.title)}</strong>
              <span className="arc-play"><Play size={17} fill="currentColor" /></span>
            </button>
          ))}
        </div>
      )}

      {showBalatroVip && (
        <section className="arc-vip-section" aria-label={vi ? "Game Cao Cấp" : "Premium VIP Games"}>
          <div className="arc-vip-head">
            <span className="arc-vip-badge">
              <Crown size={14} />
              {vi ? "GAME CAO CẤP · VIP VAULT" : "PREMIUM VIP · ACCOUNT PROTECTED"}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200">
              <Lock size={13} />
              {vi ? "Yêu cầu Tài khoản & Mật khẩu được duyệt" : "Requires Approved Account & Password"}
            </span>
          </div>
          <div className="arc-vip-card">
            <Cover slug="balatro" />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-[#FFE699]">
                  {ENV.SOLO_SPRITES ? "Balatro Solo Vault" : "MaTau Solo"}
                </h2>
                <span className="rounded-md border border-cyan-400/50 bg-cyan-950/70 px-2 py-0.5 text-[11px] font-extrabold text-cyan-200">
                  1P ROGUELIKE · CLOUD SAVE
                </span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-200">
                {vi
                  ? "Siêu phẩm Poker Roguelike xây bộ 150 Joker, 15 Bộ bài, 8 Cược Stake & 20 Thử thách. Lưu ván tự động theo tài khoản riêng (có thể gửi yêu cầu cấp mật khẩu ngay tại cổng)."
                  : "Deckbuilding Poker Roguelike with 150 Jokers, 15 Decks, 8 Stakes & 20 Challenges. Cloud auto-save locked to your private approved account."}
              </p>
            </div>
            <div className="arc-vip-actions">
              <a href="/balatro" className="arc-vip-play">
                <KeyRound size={17} />
                {vi ? "CHƠI SOLO" : "PLAY SOLO"}
              </a>
              <a href="/admin" className="arc-vip-admin">
                <ShieldCheck size={14} />
                {vi ? "Bảng Admin (/admin)" : "Admin Panel (/admin)"}
              </a>
            </div>
          </div>
        </section>
      )}

      {!filtered.length && !showBalatroVip && <p>{vi ? "Không tìm thấy game" : "No games found"}</p>}
      {!backendOnline && <p>{vi ? "Đang kết nối máy chủ…" : "Connecting…"}</p>}

      {game && (
        <div className="arc-shade" onClick={() => open(null)}>
          <section role="dialog" aria-modal="true" className="arc-modal" onClick={(e) => e.stopPropagation()}>
            <button className="arc-close" aria-label={t("close")} onClick={() => open(null)}><X /></button>
            <div className="arc-heading">
              <Cover slug={game.slug} />
              <div>
                <h2>{pick(game.title)}</h2>
                {game.minPlayers}–{game.maxPlayers} {vi ? "người" : "players"}
              </div>
            </div>
            <select
              className="arc-choice"
              aria-label={vi ? "Chọn game" : "Game"}
              value={game.slug}
              onChange={(e) => open(catalog.find((g) => g.slug === e.target.value)!)}
            >
              {catalog.map((g) => (
                <option key={g.slug} value={g.slug}>{pick(g.title)}</option>
              ))}
            </select>

            {game.pointTable && (
              <fieldset>
                <legend>{vi ? "Tiền vốn vào bàn (Mệnh giá 1 ăn 1, không quy đổi)" : "Starting Stack (1:1 direct value)"}</legend>
                {BUY_IN_AMOUNTS.map((amt) => (
                  <button key={amt} type="button" aria-pressed={buyIn === amt} onClick={() => setBuyIn(amt)}>
                    🪙 {vnd(amt)}
                  </button>
                ))}
                <p>
                  {vi
                    ? `Mỗi người nhận ${vnd(buyIn)} tiền vốn. Vào bàn hoặc hết tiền lấy thêm sẽ tự ghi vào Sổ bàn cho mọi người biết.`
                    : `Everyone starts with ${vnd(buyIn)} chips. Any extra top-ups are logged publicly in the Table Ledger.`}
                </p>
              </fieldset>
            )}

            <div className="arc-launch">
              <button disabled={!backendOnline} onClick={() => enter(false)} data-create>
                <Users size={17} />{vi ? "Tạo phòng" : "Create room"}
              </button>
              <button disabled={!backendOnline} onClick={() => enter(true)} data-practice>
                <Bot size={18} />{vi ? "Chơi với bot" : "Play bots"}
              </button>
            </div>

            <button
              type="button"
              style={{ width: "100%", marginTop: 8, padding: "8px 12px", borderRadius: 10, background: "#1e293b", color: "#ffd600", fontWeight: 700 }}
              onClick={() => openRules(game)}
            >
              📖 {vi ? "Xem luật chơi chi tiết" : "Read Detailed Rules"}
            </button>
          </section>
        </div>
      )}

      {rulesGame ? <QuickRulesModal open manifest={rulesGame} onClose={() => openRules(null)} /> : null}
      <SeatProfileModal open={name} current={profile} onSave={onChangeProfile} onClose={() => edit(false)} />
    </div>
  );
}
