import { formatRunClock } from "./VsHud";
import { VsPages } from "./VsPages";
import { floorLoot, modifierGoals } from "../../../contracts/catalog-vs-progress";
import { VS_STAGES } from "../data/catalog-stages";
import { useState } from "react";
import type { VsProfile } from "../../../contracts/vampire-survivors";
import { VS_CHARACTERS } from "../data/catalog-characters";
import { VS_PASSIVES, VS_WEAPONS } from "../data/catalog-weapons";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

export interface VsCompendiumModalProps {
  profile: VsProfile;
  lang: VsLang;
  initialTab: "collection" | "unlocks" | "bestiary";
  onClose: () => void;
}

export function VsCompendiumModal({ profile, lang, initialTab, onClose }: VsCompendiumModalProps) {
  const t = VS_COPY[lang];
  const [tab, setTab] = useState(initialTab);
  const i = lang === "vi" ? 0 : 1;
  const goals = [
    ...(profile.unlockedModifiers.includes("endless") && !profile.unlockAll ? [{
      name: lang === "vi" ? "Sống sót 30 phút" : "Survive 30 minutes",
      hint: lang === "vi" ? "Đã đạt mốc 30:00 ở một màn chính." : "Reached 30:00 on a main stage.",
      done: true,
    }] : []),
    ...VS_STAGES.map((st) => {
      const record = profile.stageRecords?.[st.key];
      const target = formatRunClock(st.timeLimitSec);
      const best = record ? formatRunClock(record.bestSeconds) : "—";
      const kills = (profile.stageKills?.[st.key] ?? 0).toLocaleString();
      return {
        name: (lang === "vi" ? "Phá đảo · " : "Clear · ") + st.name[lang],
        hint: lang === "vi"
          ? `Kỷ lục ${best} / ${target} · ${record?.clears ?? 0} lần · ${kills} quái`
          : `Best ${best} / ${target} · ${record?.clears ?? 0} clears · ${kills} kills`,
        done: Boolean(record?.clears),
      };
    }),
    ...VS_STAGES.map((st) => ({
      name: st.name[lang],
      hint: st.unlockHint[lang],
      done: profile.unlockedStages.includes(st.key),
    })),
    ...Object.entries(modifierGoals).map(([name, hint]) => ({
      name,
      hint: hint[i],
      done: profile.unlockedModifiers.some((k) => k === name),
    })),
  ];
  const allItems = [
    ...Object.entries(floorLoot).map(([key, item]) => ({ key, name: item[i + 1], icon: item[0], evolved: false })),
    ...Object.values(VS_WEAPONS).map((w) => ({ key: w.key, name: w.name, icon: w.icon, evolved: Boolean(w.evolved) })),
    ...Object.values(VS_PASSIVES).map((p) => ({ key: p.key, name: p.name, icon: p.icon, evolved: false })),
  ];
  const found = allItems.filter((it) => profile.collection.includes(it.key)).length;
  const bestiaryEntries = Object.entries({
    ...Object.fromEntries(Object.keys(profile.bestiaryDeaths).map((k) => [k, 0])),
    ...profile.bestiaryKills,
  }).sort((a, b) => b[1] - a[1]);

  return (
    <div className="vs-modal-backdrop" role="dialog" aria-modal="true">
      <div className="vs-panel vs-modal-card vs-modal-card--wide">
        <div className="vs-panel-title" style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className={tab === "collection" ? "vs-btn vs-btn--gold vs-btn--sm" : "vs-btn vs-btn--slate vs-btn--sm"}
            onClick={() => setTab("collection")}
          >
            <VsSpriteIcon spriteKey="item_king_bible" size={16} />
            <span>{t.collection}</span>
          </button>
          <button
            type="button"
            className={tab === "unlocks" ? "vs-btn vs-btn--gold vs-btn--sm" : "vs-btn vs-btn--slate vs-btn--sm"}
            onClick={() => setTab("unlocks")}
          >
            <VsSpriteIcon spriteKey="item_crown" size={16} />
            <span>{t.unlocks}</span>
          </button>
          <button
            type="button"
            className={tab === "bestiary" ? "vs-btn vs-btn--gold vs-btn--sm" : "vs-btn vs-btn--slate vs-btn--sm"}
            onClick={() => setTab("bestiary")}
          >
            <VsSpriteIcon spriteKey="item_skull_omaniac" size={16} />
            <span>{t.bestiary}</span>
          </button>
        </div>

        <div className="vs-archive" style={{ padding: 14, overflowY: "auto", flex: 1 }}>
          {tab === "collection" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(112px, 1fr))", gap: 8 }}>
              <div style={{ gridColumn: "1/-1", fontWeight: 900, color: "#ffe999" }}>
                {t.collection} · {found}/{allItems.length} · {Math.floor((100 * found) / allItems.length)}%
                <progress value={found} max={allItems.length} style={{ width: "100%", accentColor: "#ffe999" }} />
              </div>
              <VsPages lang={lang} cellWidth={96} rowHeight={86} className="vs-items">
                {allItems.map((it) => {
                  const seen = profile.collection.includes(it.key);
                  return (
                    <div
                      key={it.key}
                      className={seen ? "vs-card-tile" : "vs-card-tile vs-card-tile--locked"}
                      style={{ cursor: "default" }}
                    >
                      <span className="vs-icon-box" style={{ borderColor: it.evolved ? "#ff6b81" : "#6b7694" }}>
                        {seen ? (
                          <VsSpriteIcon
                            spriteKey={it.key in VS_WEAPONS || it.key in VS_PASSIVES ? `item_${it.key}` : it.key}
                            size={34}
                            fallback={it.icon}
                          />
                        ) : "?"}
                      </span>
                      <span className="vs-card-name">{seen ? it.name : "???"}</span>
                    </div>
                  );
                })}
              </VsPages>
            </div>
          )}

          {tab === "unlocks" && (
            <VsPages lang={lang} cellWidth={330} rowHeight={80} className="vs-goals" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {goals.map((g) => (
                <div key={g.name} className="vs-panel vs-panel--dark" style={{ padding: "8px 12px" }}>
                  <strong style={{ color: g.done ? "#86efac" : "#fff3b0" }}>
                    {g.done ? "✓" : "☐"} {g.name}
                  </strong>
                  <div style={{ fontSize: 12, color: "#cbd5e1" }}>{g.hint}</div>
                </div>
              ))}
              {VS_CHARACTERS.map((ch) => {
                const done = profile.unlockedChars.includes(ch.key);
                return (
                  <div
                    key={ch.key}
                    className="vs-panel vs-panel--dark"
                    style={{
                      padding: "8px 12px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 900, color: done ? "#86efac" : "#fff3b0" }}>
                        {done ? "✓" : "☐"} {ch.name} {ch.surname}
                      </div>
                      <div style={{ fontSize: 12, color: "#cbd5e1" }}>{ch.unlockHint[lang]}</div>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 800, color: done ? "#86efac" : "#94a3b8" }}>
                      {done ? (lang === "vi" ? "Đã mở" : "Unlocked") : t.locked}
                    </span>
                  </div>
                );
              })}
            </VsPages>
          )}

          {tab === "bestiary" && (
            <div>
              <div style={{ fontSize: 13, marginBottom: 10, color: "#ffe999", fontWeight: 800 }}>
                {lang === "vi"
                  ? `Tổng quái đã hạ: ${profile.totalKills.toLocaleString()} · Tổng số ván: ${profile.totalRuns}`
                  : `Total Defeated: ${profile.totalKills.toLocaleString()} · Total Runs: ${profile.totalRuns}`}
              </div>
              {bestiaryEntries.length === 0 ? (
                <div style={{ opacity: 0.75, fontSize: 13 }}>
                  {lang === "vi"
                    ? "Chưa ghi nhận quái vật nào. Hãy vào trận đầu tiên!"
                    : "No enemies recorded yet. Play your first run!"}
                </div>
              ) : (
                <VsPages lang={lang} cellWidth={330} rowHeight={38} tableHead={
                  <thead>
                    <tr>
                      <th>{lang === "vi" ? "Quái vật" : "Enemy"}</th>
                      <th>{lang === "vi" ? "Đã hạ" : "Defeated"}</th>
                      <th>{lang === "vi" ? "Bị hạ bởi" : "Deaths to"}</th>
                    </tr>
                  </thead>}>
                    {bestiaryEntries.map(([enemy, kills]) => (
                      <tr key={enemy}>
                        <td style={{ textTransform: "capitalize", fontWeight: 800 }}>{enemy.replace(/_/g, " ")}</td>
                        <td>{kills.toLocaleString()}</td>
                        <td>{(profile.bestiaryDeaths[enemy] ?? 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </VsPages>
              )}
            </div>
          )}
        </div>

        <div
          style={{
            padding: "10px 14px",
            borderTop: "2px solid rgba(230,195,78,0.35)",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <button type="button" className="vs-btn vs-btn--red" onClick={onClose}>
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
