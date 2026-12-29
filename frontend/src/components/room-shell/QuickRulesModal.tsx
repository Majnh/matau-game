import { useI18n } from "../../i18n/use-i18n";
import { tableFor } from "../../games-ui";
import type { GameManifest } from "../../contracts";
import { AuroraDialog } from "../aurora/AuroraDialog";

export function Rules({ manifest: g }: { manifest: GameManifest }) {
  const { pick, locale } = useI18n();
  const Example = tableFor(g.slug)?.Example;
  return (
    <>
      {Example && (
        <div className="aurora-example-box">
          <Example locale={locale} />
        </div>
      )}
      {g.quickRules && g.quickRules.length > 0 && (
        <ol className="arc-rules">
          {g.quickRules.map((r, i) => (
            <li key={i}>
              <span className="aurora-mint-text font-extrabold">{i + 1}.</span>
              <span>{pick(r)}</span>
            </li>
          ))}
        </ol>
      )}
      {g.cardGuide && (
        <div className="arc-guide">
          {Object.values(g.cardGuide).map((c) => (
            <p key={c.name.en}>
              <b>{pick(c.name)}</b> · {pick(c.effect)}
            </p>
          ))}
        </div>
      )}
    </>
  );
}

export function QuickRulesModal({
  open,
  manifest,
  onClose,
}: {
  open: boolean;
  manifest: GameManifest;
  onClose: () => void;
}) {
  const { locale, pick, t } = useI18n();
  if (!open) return null;
  const vi = locale === "vi";
  const heading = vi
    ? `📖 Luật Chơi Nhanh 10 Giây — ${pick(manifest.title)}`
    : `📖 10-Second Quick Rules — ${pick(manifest.title)}`;

  return (
    <AuroraDialog title={heading} wide onClose={onClose}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#B8C7D9]">
          {manifest.minPlayers}–{manifest.maxPlayers} {t("playersUnit")}
          {pick(manifest.tagline) ? ` · ${pick(manifest.tagline)}` : ""}
        </span>
        <span className="aurora-pill" data-mint="true">
          {vi ? "Song ngữ VI / EN" : "Bilingual VI / EN"}
        </span>
      </div>
      <Rules manifest={manifest} />
      <div className="mt-4 flex justify-end">
        <button type="button" className="glass-btn" onClick={onClose}>
          {t("close")}
        </button>
      </div>
    </AuroraDialog>
  );
}
