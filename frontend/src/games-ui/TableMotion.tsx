import { useLayoutEffect, useRef } from "react";
import type { Props } from "./kit";
import { sound, useQuiet } from "./kit";
import type { PlayingView } from "../contracts/playing";
import "./motion.css";

type Snapshot = Partial<PlayingView> & { course?: number; round?: number; last?: { actor: string } };
const cardText = (c: string) => " A23456789TJQK"[Number(c.slice(2))]!.replace("T", "10") + "♠♥♣♦"["SHCD".indexOf(c[1]!)];

/**
 * Animates public table motions:
 * - In Poker, betting/calling/raising tosses ROUND CASINO CHIPS (`.mt-toss.chip`) into the Pot — never playing cards!
 * - In trick/discard games (Phỏm, Sâm Lốc), played cards fly onto the table.
 */
export function TableMotion({ room: r, manifest: g }: Props) {
  const marker = useRef<HTMLSpanElement>(null);
  const prev = useRef<Snapshot | null>(null);
  const quiet = useQuiet();
  const v = r.gameView as Snapshot | null;
  const fx = r.reaction;
  const lastFx = useRef(fx?.at);

  useLayoutEffect(() => {
    const before = prev.current;
    prev.current = v;
    const table = marker.current?.parentElement?.querySelector<HTMLElement>(".mt-table");
    if (!table || quiet || !v) return;
    const seats = Array.from(table.querySelectorAll<HTMLElement>("[data-seat]"));
    const middle = [table.clientWidth / 2, table.clientHeight / 2] as const;

    function fly(seat: HTMLElement, deal: boolean, delay: number, label = "", offset = 0, isChip = false) {
      const el = document.createElement("i");
      el.className = "mt-toss" + (isChip ? " chip" : label ? " face" : "");
      el.textContent = label || "✦";
      if (!isChip && /[♥♦]/.test(label)) el.style.color = "#c51c47";
      table!.append(el);
      const rand = crypto.getRandomValues(new Uint8Array(2));
      const tilt = ((rand[0]! / 255) - 0.5) * 32;
      const source = { transform: `translate(${seat.offsetLeft}px,${seat.offsetTop}px) rotate(${tilt}deg) scale(.72)` };
      const dest = { transform: `translate(${middle[0] + offset}px,${middle[1] - (isChip ? 28 : 0)}px) rotate(${-tilt / 3}deg)` };
      const path = [
        { ...source, opacity: 0 },
        { ...source, opacity: 1, offset: 0.08 },
        {
          transform: `translate(${(seat.offsetLeft + middle[0]) / 2}px,${(seat.offsetTop + middle[1]) / 2 - 22 - rand[1]! / 12}px) rotate(${tilt}deg) scale(1.16)`,
          opacity: 1,
        },
        { ...dest, offset: 0.88, opacity: 1 },
        { ...dest, opacity: 0 },
      ];
      const anim = el.animate(path, {
        duration: deal ? 340 : isChip ? 460 : 520,
        direction: deal ? "reverse" : "normal",
        delay,
        fill: "both",
        easing: "ease-in-out",
      });
      anim.onfinish = () => el.remove();
    }

    if (r.phase === "IN_MATCH" && (!before || v.round !== before.round || v.course !== before.course) && !before?.turn) {
      const n = v.hand?.length || v.players?.[0]?.count || 2;
      const gap = Math.min(100, 1550 / Math.max(1, seats.length * n));
      seats.forEach((seat, i) => {
        const count = Number(seat.querySelector<HTMLElement>("[data-cards]")?.dataset.cards ?? n);
        for (let j = 0; j < count; j++) fly(seat, true, (j * seats.length + i) * gap);
      });
      return;
    }

    if (!before || before.turn === v.turn) return;
    if (g.slug === "ban-tiec-combo") seats.forEach((x) => fly(x, false, 0));
    if (g.slug === "lat-mat" && v.last) {
      const who = seats.find((x) => x.dataset.seat === v.last?.actor);
      if (who) fly(who, false, 0);
    }
    if (!g.pointTable) return;
    const seat = seats.find((x) => x.dataset.seat === before.actor);
    if (!seat) return;

    if (g.slug === "poker") {
      // Poker: ONLY toss round casino chips into the pot when a player bets/calls/raises!
      const actorAfter = v.players?.find((x) => x.id === before.actor);
      const potDelta = (v.totalPot ?? 0) - (before.totalPot ?? 0);
      if (!actorAfter?.out && potDelta > 0) {
        sound.playClack(1.25);
        fly(seat, false, 0, `+${potDelta}`, -8, true);
        if (potDelta >= 10) fly(seat, false, 70, "🪙", 10, true);
      }
      return;
    }

    const count =
      (v.players?.find((x) => x.id === before.actor)?.count ?? 0) -
      (before.players?.find((x) => x.id === before.actor)?.count ?? 0);
    if (count > 0) fly(seat, true, 0);
    if (count < 0 && v.board?.length) {
      v.board.forEach((c, i) => fly(seat, false, 45 * i, cardText(c), (i - (v.board!.length - 1) / 2) * 18));
    }
  }, [v?.turn, v?.course, v?.round, r.phase, quiet, g.slug, g.pointTable]);

  useLayoutEffect(() => {
    if (!fx || lastFx.current === fx.at) return;
    lastFx.current = fx.at;
    const table = marker.current?.parentElement?.querySelector<HTMLElement>(".mt-table");
    if (!table) return;
    const seats = Array.from(table.querySelectorAll<HTMLElement>("[data-seat]"));
    const a = seats.find((x) => x.dataset.seat === fx.from);
    const b = seats.find((x) => x.dataset.seat === fx.to);
    if (!a || !b) return;
    const el = document.createElement("span");
    el.className = "mt-emoji";
    el.textContent = fx.icon;
    table.append(el);
    const x = b.offsetLeft;
    const y = b.offsetTop;
    const at = (px: number, py: number) => `translate(${px}px,${py}px)`;
    sound.playCardLift();
    const anim = el.animate(
      quiet
        ? [{ transform: at(x, y) }, { transform: at(x, y), opacity: 0 }]
        : [
            { transform: at(a.offsetLeft, a.offsetTop) + " scale(.4)" },
            { transform: at((a.offsetLeft + x) / 2, (a.offsetTop + y) / 2 - 50) + " rotate(25deg)" },
            { transform: at(x, y) + " scale(1.45)", offset: 0.65 },
            { transform: at(x, y) + " scale(.9)", offset: 0.82 },
            { transform: at(x, y - 26), opacity: 0 },
          ],
      { duration: 1100, easing: "ease-out" }
    );
    anim.onfinish = () => el.remove();
    return () => el.remove();
  }, [fx?.at, fx?.from, quiet]);

  return <span ref={marker} hidden />;
}
