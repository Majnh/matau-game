import { useState } from "react";
import { ArrowRight, Pencil, Search } from "lucide-react";
import type { GameManifest, RoomProfile } from "../../contracts";
import { ENV } from "../../config/env";
import { useI18n } from "../../i18n/use-i18n";
import { getAvatarPreset } from "../../themes/master-theme";
import { generateRoomCode } from "../../utils/crypto-id";
import { SeatProfileModal } from "../room-shell/SeatProfileModal";
import { QuickRulesModal } from "../room-shell/QuickRulesModal";
import { LobbyPremium } from "../../solo-vault/PremiumShelf";
import { premiumGames } from "../../solo-vault/premiumGames";
import { Cover } from "./Cover";
import { QuickLaunchModal } from "./QuickLaunchModal";
import "./arcade.css";

interface Props {
  catalog: readonly GameManifest[];
  liveSlugs: ReadonlySet<string>;
  backendOnline: boolean;
  profile: RoomProfile;
  onChangeProfile: (profile: RoomProfile) => void;
  onEnterRoom: (room: {
    roomCode: string;
    initialSlug: string;
    practice?: boolean;
    unit?: number;
    spectator?: boolean;
  }) => void;
}

type CategoryTab = "all" | "cards" | "boardgame";

const CARD_SLUGS = new Set(["sam-loc", "phom", "poker", "xi-rach"]);
const ORDER = ["lat-mat", "sam-loc", "phom", "poker", "xi-rach", "xep-so", "ban-tiec-combo"];
const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]/g, "");
const isCardGame = (g: GameManifest) => Boolean(g.pointTable || CARD_SLUGS.has(g.slug));

export function LobbyScreen({ catalog, backendOnline, profile, onChangeProfile, onEnterRoom }: Props) {
  const { locale, pick } = useI18n();
  const vi = locale === "vi";
  const [editingProfile, setEditingProfile] = useState(false);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<CategoryTab>("all");
  const [game, setGame] = useState<GameManifest | null>(null);
  const [rulesGame, setRulesGame] = useState<GameManifest | null>(null);
  const [buyIn, setBuyIn] = useState<number>(100);
  const [code, setCode] = useState("");
  const [spectator, setSpectator] = useState(false);

  const avatar = getAvatarPreset(profile.avatarId);
  const sortedCatalog = [...catalog].sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));
  const cardCount = sortedCatalog.filter(isCardGame).length;
  const boardCount = sortedCatalog.length - cardCount;

  const tabs: { id: CategoryTab; label: string; count: number }[] = [
    { id: "all", label: vi ? "Tất cả" : "All", count: sortedCatalog.length },
    { id: "cards", label: vi ? "♠️ Bài Tây" : "♠️ Playing Cards", count: cardCount },
    { id: "boardgame", label: vi ? "🎭 Boardgame" : "🎭 Boardgames", count: boardCount },
  ];

  const filtered = sortedCatalog.filter((g) => {
    const matchTab = tab === "all" || (tab === "cards" ? isCardGame(g) : !isCardGame(g));
    if (!matchTab) return false;
    if (!query.trim()) return true;
    const aliases =
      g.slug === "xi-rach" ? "xi dach blackjack"
      : g.slug === "phom" ? "ta la"
      : g.slug === "poker" ? "texas holdem"
      : g.slug === "lat-mat" ? "coup lat mat"
      : g.slug;
    const catWord = isCardGame(g) ? "bai tay playing cards tu lo kho" : "boardgame";
    return fold([g.title.vi, g.title.en, g.slug, aliases, catWord].join(" ")).includes(fold(query));
  });

  const matchingPremium = premiumGames.filter((p) =>
    !query.trim() || fold([p.title, p.keywords, "solo premium vip game cao cap"].join(" ")).includes(fold(query))
  );
  const showPremium = ENV.SOLO_ENABLED && matchingPremium.length > 0;

  const enterSelectedGame = (practice: boolean) => {
    if (!game) return;
    onEnterRoom({
      roomCode: generateRoomCode(),
      initialSlug: game.slug,
      unit: game.pointTable ? buyIn : undefined,
      practice,
    });
  };

  return (
    <div className="arc-lobby">
      <div className="arc-command glass-bar">
        <label className="arc-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            placeholder={vi ? "Tìm game: Coup, Sâm Lốc, Phỏm…" : "Search games: Coup, Poker…"}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setTab("all"); }}
          />
        </label>

        <form
          className="arc-code-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.length >= 4) onEnterRoom({ initialSlug: "lat-mat", roomCode: code, spectator });
          }}
        >
          <input
            value={code}
            placeholder={vi ? "Nhập mã phòng…" : "Room code…"}
            aria-label={vi ? "Mã phòng" : "Room code"}
            maxLength={10}
            inputMode="numeric"
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
          />
          <button
            type="submit"
            className="arc-join-btn"
            data-ready={code.length >= 4}
            disabled={code.length < 4}
          >
            {vi ? "Vào" : "Join"} <ArrowRight size={14} />
          </button>
          <label className="arc-watch-check" title={vi ? "Vào ghế Khán giả" : "Join as Spectator"}>
            <input type="checkbox" checked={spectator} onChange={(e) => setSpectator(e.target.checked)} />
            <span>{vi ? "Xem" : "Watch"}</span>
          </label>
        </form>

        <div className="arc-profile-line">
          <button type="button" className="arc-profile" onClick={() => setEditingProfile(true)}>
            <span className="arc-online-dot" aria-hidden="true" />
            <span className="arc-avatar-mini" style={{ background: avatar.bgHex }} aria-hidden="true">
              {avatar.emoji}
            </span>
            <b>{profile.displayName}</b>
            <Pencil size={13} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="arc-create mint-cta"
            onClick={() => { setBuyIn(100); setGame(filtered[0] ?? sortedCatalog[0] ?? null); }}
          >
            ＋ {vi ? "Tạo phòng" : "Create room"}
          </button>
        </div>
      </div>

      <div className="arc-filter-bar">
        <nav className="arc-tabs" aria-label={vi ? "Lọc thể loại game" : "Game categories"}>
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={tab === item.id}
              onClick={() => { setTab(item.id); setQuery(""); }}
            >
              {item.label} ({item.count})
            </button>
          ))}
        </nav>
        <p className="arc-filter-hint">
          {vi ? "Chơi trực tiếp trên trình duyệt · Không cần đăng nhập" : "Play in browser · No sign-in required"}
        </p>
      </div>

      {filtered.length > 0 && (
        <div className="arc-shelf">
          {filtered.map((g) => (
            <button
              key={g.slug}
              type="button"
              data-title={g.slug}
              className="arc-box"
              onClick={() => { setBuyIn(100); setGame(g); }}
            >
              <Cover slug={g.slug} />
              <span className="arc-cat">
                {isCardGame(g) ? (vi ? "Bài Tây" : "Cards") : "Boardgame"}
              </span>
              <span className="arc-count">
                {g.minPlayers}–{g.maxPlayers} {vi ? "người" : "P"}
              </span>
              <span className="arc-card-foot glass-footer">
                <strong>{pick(g.title)}</strong>
                <span>{vi ? "Chơi ngay →" : "Play now →"}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {showPremium && <LobbyPremium games={matchingPremium} />}

      {!filtered.length && !showPremium && (
        <p className="arc-empty">{vi ? "Không tìm thấy game phù hợp." : "No matching games found."}</p>
      )}
      {!backendOnline && (
        <p className="arc-empty">{vi ? "Đang kết nối máy chủ…" : "Connecting to server…"}</p>
      )}

      {game && (
        <QuickLaunchModal
          game={game}
          catalog={sortedCatalog}
          buyIn={buyIn}
          backendOnline={backendOnline}
          onSelectGame={(next) => { setBuyIn(100); setGame(next); }}
          onChangeBuyIn={setBuyIn}
          onEnter={enterSelectedGame}
          onOpenRules={(target) => setRulesGame(target)}
          onClose={() => setGame(null)}
        />
      )}

      {rulesGame && <QuickRulesModal open manifest={rulesGame} onClose={() => setRulesGame(null)} />}
      <SeatProfileModal open={editingProfile} current={profile} onSave={onChangeProfile} onClose={() => setEditingProfile(false)} />
    </div>
  );
}
