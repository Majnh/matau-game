import { reactions } from "../contracts/playing";
import { Children, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { BilingualText, GameManifest, LocaleCode, RoomPublicState } from "../contracts";
import type { CardMove } from "../contracts/playing";
import type { FeastAction, RowAction, RoyalAction } from "../contracts/games";
import { soundEngine as sound } from "../audio/sound-engine";
import { useI18n, useUiPrefs } from "../i18n/use-i18n";
import { Art } from "./Art";
import { StageSeats } from "./StageSeats";
import { TableFooterActions } from "./TableControls";
import "./table.css";

export type Props = {
  room: RoomPublicState;
  manifest: GameManifest;
  myPlayerId: string;
  isHost: boolean;
  onOpenMyProfile: () => void;
  onApplyRecommended: () => void;
  onOpenRules: () => void;
  send?: (cmd: import("../contracts").RoomCommand) => void;
  onAddBot: () => void;
  onStartMatch: () => void;
  onReport: () => void;
  play: (action: RoyalAction | RowAction | FeastAction | CardMove) => void;
};
export type Info = { id: string; label: string; tag: string; hint?: string; ink?: string };
export const bi = (vi: string, en: string) => ({ vi, en });
export const vars = (custom: Record<string, string | number>) => custom as CSSProperties;
export const person = (p: Props, id?: string | null) =>
  p.room.seats.find((x) => x.playerId === id)?.displayName ?? "—";
export const useQuiet = () =>
  useUiPrefs((s) => s.lowMotion) || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export { sound };

export function useTable(p: Props) {
  const { locale } = useI18n();
  const seat = p.room.seats.find((x) => x.playerId === p.myPlayerId);
  return {
    locale, quiet: useQuiet(), me: p.myPlayerId,
    live: p.room.phase === "IN_MATCH",
    canPlay: p.room.phase === "IN_MATCH" && seat?.status === "CONNECTED",
  };
}

export function Card({
  info, selected, liftedWin, onClick, disabled, foil, compact, back,
}: {
  info: Info; selected?: boolean; liftedWin?: boolean; onClick?: () => void;
  disabled?: boolean; foil?: boolean; compact?: boolean; back?: boolean;
}) {
  const quiet = useQuiet();
  const Wrapper = onClick ? "button" : "span";
  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      className={"mt-card" + (back ? " back" : "") + (compact ? " tiny" : "") + (selected ? " chosen" : "") + (liftedWin ? " win-lift" : "") + (foil ? " foil" : "")}
      style={vars({ "--ink": info.ink ?? "#802344" })}
      data-card={info.id} disabled={disabled}
      aria-label={info.label + " " + info.tag} title={info.hint ?? info.label}
      aria-pressed={onClick ? Boolean(selected) : undefined}
      onPointerMove={(e) => {
        if (quiet || disabled || !onClick || e.pointerType === "touch") return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 24 + "deg");
        e.currentTarget.style.setProperty("--rx", (0.5 - (e.clientY - r.top) / r.height) * 24 + "deg");
      }}
      onPointerLeave={(e) => { e.currentTarget.style.removeProperty("--rx"); e.currentTarget.style.removeProperty("--ry"); }}
      onClick={onClick && (() => { sound.playCardLift(); onClick(); })}
    >
      <span className="mt-trim" />
      {back ? <b>✦</b> : <><b>{info.tag}</b><Art id={info.id} /><strong>{info.label}</strong></>}
    </Wrapper>
  );
}

export function Fan({ children, count }: { children: ReactNode; count: number }) {
  return (
    <div className="mt-fan" style={vars({ "--count": count })}>
      {Children.map(children, (c, i) => <div style={vars({ "--i": i })}>{c}</div>)}
    </div>
  );
}

export function Key({ children, onClick, color = "cyan", disabled, code }: {
  children: ReactNode; onClick: () => void; color?: string; disabled?: boolean; code?: string;
}) {
  return (
    <button type="button" disabled={disabled} data-action={code} className={"mt-key " + color}
      onClick={() => { sound.playClack(); onClick(); }}>
      {children}
    </button>
  );
}

export type SeatInfo = {
  balance?: number; id: string; detail: string; active?: boolean; count?: number; out?: boolean;
  isDealer?: boolean;
  shownCards?: Info[]; winningCardIds?: ReadonlySet<string>; handRank?: BilingualText; isWinner?: boolean;
};

function Timer({ deadline, mine }: { deadline: number; mine: boolean }) {
  const [now, set] = useState(Date.now);
  useEffect(() => { const t = setInterval(() => set(Date.now()), 250); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  return <time role="timer" className={mine && left <= 5 ? "urgent" : ""} style={vars({ "--beat": 420 + Math.max(0, left - 1) * 120 + "ms" })}>{left}s</time>;
}

export function Stage({
  p, seats = [], children, actor, target, aim, status, hand, controls, header, effect, notice,
}: {
  p: Props; seats?: SeatInfo[]; children: ReactNode; actor?: string; target?: string | null;
  aim?: (id: string) => void; status?: ReactNode; hand?: ReactNode; controls?: ReactNode;
  header?: ReactNode; effect?: ReactNode; notice?: ReactNode;
}) {
  const { pick, t } = useI18n();
  const { room: r, myPlayerId: me, manifest: g } = p;
  const [recipient, setRecipient] = useState("");
  const waiting = r.phase === "WAITING";
  const podium = r.phase === "SETTLEMENT";
  const observer = !r.seats.some((s) => s.playerId === me && s.status !== "BOT");
  const home = Math.max(0, r.seats.findIndex((s) => s.playerId === me));
  const n = r.seats.length;
  const quiet = useQuiet();
  const mine = seats.some((x) => x.id === me && x.active) && r.seats.some((s) => s.playerId === me && s.status === "CONNECTED");
  const subject = r.seats.findIndex((s) => s.playerId === target);

  function pos(index: number) {
    const a = ((index - home) * 2 * Math.PI) / Math.max(1, n);
    const y = 50 + 44 * Math.cos(a);
    return [50 - 43 * Math.sin(a), actor && index !== home ? Math.min(y, 74) : y] as const;
  }

  return (
    <div
      className={"mt-studio" + (quiet ? " still" : "")} data-game={g.slug} data-count={n} data-phase={r.phase}
      style={vars({ "--felt": g.theme.tablePrimaryHex, "--shade": g.theme.tableSecondaryHex, "--gold": g.theme.accentGlowHex, "--back": g.theme.cardBackAccentHex })}
    >
      {header}
      <div className="mt-table">
        <div className="mt-bed"><div className="mt-rail"><div className="mt-cloth"><i /><i /><i /><i />
          <div className="mt-etch" aria-hidden="true">{g.slug === "lat-mat" ? "♛" : g.slug === "xep-so" ? "✥" : "✿"}</div>
        </div></div></div>
        <div className="mt-center">{children}</div>
        {subject >= 0 && (
          <svg className="mt-beam" aria-hidden="true">
            {[8, 3, 1].map((w) => (
              <line key={w} x1="50%" y1="50%" x2={pos(subject)[0] + "%"} y2={pos(subject)[1] + "%"}
                stroke={w === 1 ? "white" : "#ff6435"} opacity={w === 8 ? 0.34 : 1} strokeWidth={w} />
            ))}
          </svg>
        )}
        <StageSeats p={p} seats={seats} actor={actor} target={target} aim={aim} pos={pos} onOpenReaction={setRecipient} />
        {effect}
        {recipient && (
          <div className="mt-reactions" onClick={() => setRecipient("")}>
            <div role="dialog" aria-label={person(p, recipient)}>
              <strong>{person(p, recipient)} · ✕</strong>
              {reactions.map((icon) => (
                <button key={icon} onClick={() => p.send?.({ type: "react", to: recipient, icon })}>{icon}</button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="mt-caption" aria-live="polite">
        <span>{podium ? pick(r.settlement?.headline) : waiting ? status || pick(r.recommendation?.summary) || pick(g.tagline) : observer ? t("spectators") : status}</span>
        {r.turnDeadlineEpochMs && !waiting && !podium && <Timer mine={mine} deadline={r.turnDeadlineEpochMs} />}
      </div>
      {hand}
      {notice}
      <TableFooterActions p={p} controls={controls} />
    </div>
  );
}

export function Example({ cards, legend, locale, links }: { cards: Info[]; links?: string[]; legend: Record<LocaleCode, string>; locale: LocaleCode }) {
  return (
    <div className={"mt-example" + (useQuiet() ? " still" : "")}>
      <div>{cards.map((info, i) => <span key={i}>{i > 0 && <b>{links?.[i - 1] ?? "➜"}</b>}<Card info={info} foil={i === cards.length - 1} /></span>)}</div>
      <p>{legend[locale]}</p>
    </div>
  );
}

export function Burst() {
  return (
    <div className="mt-burst">
      {Array.from({ length: 26 }, (_, i) => (
        <i key={i} style={vars({ "--angle": i * 137 + "deg", "--reach": 40 + (i % 7) * 13 + "px", "--delay": (i % 4) * 28 + "ms" })} />
      ))}
    </div>
  );
}
