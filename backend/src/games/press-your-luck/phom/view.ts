import { frame, option, show } from "../../french";
import { text } from "../../../contracts/game-config";
import { best, options } from "./cards";
import { mayTake, type State } from "./rules";

export function view(s: State, id: string | null) {
  const v = frame(
    s,
    id,
    text("Phỏm (Tá Lả)", "Phom"),
    s.top ? [s.top] : [],
    (i) => {
      const pl = s.players[i]!;
      const tag = pl.redeal ? " · TÁI!" : pl.lowered ? " · Đã hạ" : "";
      return `${Math.min(4, pl.drops)}/4 · ${pl.taken.length} ăn${tag}`;
    }
  );
  if (v.actor === id) {
    const p = s.players[s.actor]!;
    if (s.discard) {
      const all = options(p.hand, p.taken);
      v.picks = all.map((a) => [a.c]);
      v.hint = v.picks[0];
      v.options = [
        option(
          "discard",
          p.redeal || p.drops >= 3 ? "Hạ & Đánh chốt" : "Đánh rác",
          p.redeal || p.drops >= 3 ? "Lower & Discard" : "Discard"
        ),
      ];
      const groups = best(p.hand, p.taken).groups.map(show).join(" · ");
      v.status = groups
        ? text((p.redeal ? "Tái hạ · " : "") + "Phỏm " + groups, (p.redeal ? "Tái · " : "") + "Melds " + groups)
        : text(p.redeal ? "Lượt Tái: Chọn 1 lá để đánh chốt" : "Chọn 1 lá rác để đánh", "Choose a card to discard");
    } else {
      if (s.deck.pile.length > 0) {
        v.options = [option("draw", p.redeal ? "Bốc Tái" : "Bốc nọc", "Draw")];
      }
      if (mayTake(s)) {
        const prev = s.players[(s.actor + s.players.length - 1) % s.players.length]!;
        const chot = prev.drops >= 4 || prev.lowered;
        v.options.push(option("take", chot ? "Ăn chốt (×4)" : "Ăn phỏm", chot ? "Take chốt (×4)" : "Take"));
      }
    }
  }
  return v;
}
