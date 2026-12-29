import type { GameManifest } from "../../contracts";
import { useI18n } from "../../i18n/use-i18n";
import { Cover } from "../lobby/Cover";

export function LiveGameSwitcherBar({
  catalog,
  selectedSlug,
  isHost,
  onSelectGame,
}: {
  catalog: readonly GameManifest[];
  selectedSlug: string;
  isHost: boolean;
  onSelectGame: (slug: string) => void;
}) {
  const { t, pick } = useI18n();
  const label = isHost ? t("liveSwitcherTitle") : t("liveSwitcherGuest");

  return (
    <div className="wr-switch-wrap">
      <span className="wr-switch-label">{label}</span>
      <label className="arc-select">
        <Cover slug={selectedSlug} />
        <select
          aria-label={label}
          value={selectedSlug}
          disabled={!isHost}
          onChange={(e) => onSelectGame(e.target.value)}
        >
          {catalog.map((g) => (
            <option key={g.slug} value={g.slug}>
              {pick(g.title)} · {g.minPlayers}–{g.maxPlayers}
            </option>
          ))}
        </select>
      </label>
      <nav className="arc-switch" aria-label={label}>
        {catalog.map((g) => (
          <button
            key={g.slug}
            type="button"
            data-switch={g.slug}
            disabled={!isHost}
            aria-pressed={g.slug === selectedSlug}
            onClick={() => g.slug !== selectedSlug && onSelectGame(g.slug)}
          >
            <Cover slug={g.slug} />
            <span>{pick(g.title)}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
