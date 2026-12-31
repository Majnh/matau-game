import { VsPages } from "./VsPages";
import { vsError } from "./vs-errors";
import { useState } from "react";
import { vsSlotCap, type VsCoopCameraMode, type VsCoopLobbyState, type VsProfile, type VsStageModifiers } from "../../../contracts/vampire-survivors";
import { VS_CHARACTER_MAP, VS_CHARACTERS } from "../data/catalog-characters";
import { VS_WEAPONS } from "../data/catalog-weapons";
import { getCoopPlayerColor } from "../render/coop-visuals";
import { VsCoopHostPanel } from "./VsCoopHostPanel";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

export interface VsCoopLobbyProps {
  profile: VsProfile;
  lang: VsLang;
  lobby: VsCoopLobbyState | null;
  selfSlot: number;
  connecting: boolean;
  error: string | null;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onSelectHero: (charKey: string) => void;
  onToggleReady: (ready: boolean) => void;
  onChangeStage: (stageKey: string) => void;
  onToggleModifier: (key: keyof VsStageModifiers, value: boolean) => void;
  onChangeCamera: (mode: VsCoopCameraMode) => void;
  onStartMatch: () => void;
  onLeave: () => void;
}

export function VsCoopLobby(p: VsCoopLobbyProps) {
  const t = VS_COPY[p.lang];
  const [joinCode, setJoinCode] = useState("");
  const [settings, setSettings] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!p.lobby) {
    const clean = joinCode.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6);
    return (
      <>
        <header className="vs-topbar">
          <div className="vs-topbar-group">
            <span className="vs-pixel-title" style={{ fontSize: 16, color: "#ffe87a" }}>👥 CO-OP 2–4P</span>
          </div>
          <div className="vs-topbar-group">
            <button type="button" className="vs-btn vs-btn--red vs-btn--sm" onClick={p.onLeave}>{t.back}</button>
          </div>
        </header>
        <div className="vs-screen-body">
          <div className="vs-panel vs-coop-entry">
            <div className="vs-panel-title" style={{ padding: "0 0 10px" }}>{t.coopTitle}</div>
            {p.error && (
              <div style={{ background: "#7f1d1d", border: "1.5px solid #fca5a5", padding: "7px 10px", fontSize: 12.5, fontWeight: 800 }}>
                ⚠ {vsError(p.error, p.lang)}
              </div>
            )}
            {p.connecting ? (
              <div style={{ textAlign: "center", padding: "18px 0", color: "#fde68a", fontWeight: 800 }}>
                ⏳ {t.coopConnecting}
              </div>
            ) : (
              <>
                <button type="button" className="vs-btn vs-btn--green vs-btn--lg" onClick={p.onCreateRoom}>
                  {t.coopCreateRoom}
                </button>
                <div style={{ textAlign: "center", fontSize: 12, color: "#cbd5e1", fontWeight: 800 }}>— {p.lang === "vi" ? "HOẶC VÀO PHÒNG BẠN BÈ" : "OR JOIN A FRIEND"} —</div>
                <form
                  className="vs-coop-join-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (clean.length === 6) p.onJoinRoom(clean);
                  }}
                >
                  <input
                    className="vs-coop-input"
                    value={clean}
                    maxLength={6}
                    placeholder={t.coopCodePlaceholder}
                    onChange={(e) => setJoinCode(e.target.value)}
                  />
                  <button type="submit" className="vs-btn vs-btn--gold" disabled={clean.length !== 6}>
                    {t.coopJoinRoom}
                  </button>
                </form>
                <div style={{ fontSize: 12, color: "#fde68a", textAlign: "center" }}>
                  {t.coopSlotCapLabel}: <strong>{t.coopSlotCapHint}</strong>
                </div>
              </>
            )}
          </div>
        </div>
      </>
    );
  }

  const self = p.lobby.members.find((m) => m.slot === p.selfSlot);
  const isHost = Boolean(self?.isHost);
  const partyCount = Math.max(1, p.lobby.members.length);
  const slotCap = vsSlotCap(Math.min(4, partyCount));
  const canStart = isHost && p.lobby.members.length >= 2 && p.lobby.members.every((m) => m.connected && m.charKey && m.ready);

  const copyInvite = () => {
    const url = `${window.location.origin}/vampire-survivors?coop=${p.lobby!.code}`;
    void navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      <header className="vs-topbar">
        <div className="vs-topbar-group">
          <div className="vs-gold-pill" style={{ minWidth: 0, letterSpacing: "0.1em" }}>
            <span style={{ fontSize: 11, color: "#cbd5e1" }}>{t.coopRoomCode}:</span>
            <span>{p.lobby.code}</span>
          </div>
          <button type="button" className="vs-btn vs-btn--gold vs-btn--sm" onClick={copyInvite}>
            {copied ? t.coopCopied : t.coopCopyLink}
          </button>
          <span className="vs-coop-badge" title={t.coopSlotCapHint}>
            🎒 {slotCap}/{slotCap} ({t.coopSlotCapHint})
          </span>
        </div>
        <div className="vs-topbar-group">
          <button type="button" className="vs-btn vs-btn--red vs-btn--sm" onClick={p.onLeave}>{t.coopLeave}</button>
        </div>
      </header>

      <div className="vs-screen-body">
        <div className="vs-coop-shell" data-settings={settings}>
          {p.error && (
            <div style={{ background: "#7f1d1d", border: "1.5px solid #fca5a5", padding: "5px 10px", fontSize: 12, fontWeight: 800 }}>
              ⚠ {vsError(p.error, p.lang)}
            </div>
          )}

          {/* 4 Player Slots */}
          <div className="vs-coop-slots">
            {[0, 1, 2, 3].map((idx) => {
              const m = p.lobby!.members.find((x) => x.slot === idx);
              const color = getCoopPlayerColor(idx);
              const hero = m?.charKey ? VS_CHARACTER_MAP[m.charKey] : undefined;
              return (
                <div
                  key={idx}
                  className={m ? "vs-coop-slot" : "vs-coop-slot vs-coop-slot--empty"}
                  style={{ ["--slot-color" as string]: color }}
                >
                  <span className="vs-coop-badge-p">P{idx + 1}</span>
                  {m ? (
                    <>
                      {hero && <VsSpriteIcon spriteKey={hero.spriteKey} palette={hero.palette} size={34} />}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 900, fontSize: 12.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {m.isHost ? "👑 " : ""}{m.username}
                          {m.slot === p.selfSlot ? ` (${t.coopYou})` : ""}
                        </div>
                        <div style={{ fontSize: 11, color: "#cbd5e1" }}>{hero?.name ?? "..."}</div>
                        <div style={{ fontSize: 10.5, fontWeight: 900, color: !m.connected ? "#fca5a5" : m.ready ? "#86efac" : "#fde047" }}>
                          {!m.connected ? `⚠ ${t.coopDisconnected}` : m.ready ? `✓ ${t.coopReady}` : `⏳ ${t.coopNotReady}`}
                        </div>
                      </div>
                    </>
                  ) : (
                    <span style={{ fontSize: 11.5, color: "#94a3b8", fontWeight: 700 }}>{t.coopWaitingSlot}</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Center Split: Hero Grid + Host Settings */}
          <button className="vs-btn vs-btn--sm vs-coop-switch" type="button" onClick={() => setSettings(!settings)}>
            {settings ? (p.lang === "vi" ? "Chọn tướng" : "Heroes") : t.options}
          </button>
          <div className="vs-coop-main" data-settings={settings}>
            <section className="vs-panel" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
              <div className="vs-panel-title" style={{ fontSize: 15, padding: "6px 10px" }}>{t.coopPickHero}</div>
              <VsPages lang={p.lang} cellWidth={86} rowHeight={84} className="vs-coop-hero-grid">
                {VS_CHARACTERS.map((char) => {
                  const owned = Boolean(p.profile.unlockAll || p.profile.purchasedChars.includes(char.key));
                  const takenBy = p.lobby!.members.find((m) => m.slot !== p.selfSlot && m.charKey === char.key);
                  const isMine = self?.charKey === char.key;
                  const disabled = !owned || Boolean(takenBy);
                  const w = VS_WEAPONS[char.startingWeapon];
                  return (
                    <button
                      key={char.key}
                      type="button"
                      disabled={disabled}
                      className={
                        isMine
                          ? "vs-card-tile vs-coop-hero-tile vs-card-tile--selected"
                          : disabled
                            ? "vs-card-tile vs-coop-hero-tile vs-card-tile--locked"
                            : "vs-card-tile vs-coop-hero-tile"
                      }
                      title={takenBy ? `${t.coopTakenBy} ${takenBy.username}` : char.passiveDesc[p.lang]}
                      onClick={() => p.onSelectHero(char.key)}
                    >
                      {takenBy && (
                        <span className="vs-coop-taken-pill" style={{ background: getCoopPlayerColor(takenBy.slot) }}>
                          🔒P{takenBy.slot + 1}
                        </span>
                      )}
                      <span className="vs-card-name" style={{ fontSize: 11 }}>{owned ? char.name : "???"}</span>
                      <VsSpriteIcon spriteKey={char.spriteKey} palette={char.palette} size={36} silhouette={!owned} />
                      <span style={{ fontSize: 10, color: isMine ? "#86efac" : "#cbd5e1", fontWeight: 800, display: "inline-flex", alignItems: "center" }}>
                        {owned && w ? <VsSpriteIcon spriteKey={`item_${w.key}`} size={16} fallback={w.icon} /> : ""}
                      </span>
                    </button>
                  );
                })}
              </VsPages>
            </section>

            <VsCoopHostPanel
              lobby={p.lobby}
              profile={p.profile}
              lang={p.lang}
              isHost={isHost}
              onChangeStage={p.onChangeStage}
              onToggleModifier={p.onToggleModifier}
              onChangeCamera={p.onChangeCamera}
            />
          </div>

          {/* Footer Action Bar */}
          <div className="vs-panel vs-panel--dark vs-coop-footer">
            <div style={{ fontSize: 12, color: "#fde68a", fontWeight: 800 }}>
              🎒 {t.coopSlotCapLabel}: <strong>{slotCap}/{slotCap}</strong>
              {!canStart && isHost && <span style={{ color: "#cbd5e1", marginLeft: 8 }}>· {t.coopNeedReady}</span>}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className={self?.ready ? "vs-btn vs-btn--slate" : "vs-btn vs-btn--gold"}
                disabled={!self?.charKey}
                onClick={() => p.onToggleReady(!self?.ready)}
              >
                {self?.ready ? t.coopCancelReady : `✓ ${t.coopReady}`}
              </button>
              {isHost && (
                <button type="button" className="vs-btn vs-btn--green vs-btn--lg" disabled={!canStart} onClick={p.onStartMatch}>
                  {t.coopStartMatch}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
