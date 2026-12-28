import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { LocaleCode } from "../../../contracts";
import type { RoyalView } from "../../../contracts/games";
import { sound } from "../../kit";
import { ALL_ROYAL_ROLES, royal } from "./i18n";

interface RoleCheatSheetProps {
  view: RoyalView;
  locale: LocaleCode;
}

export function RoleCheatSheet({ view, locale }: RoleCheatSheetProps) {
  const [open, setOpen] = useState(false);
  const vi = locale === "vi";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="lm-cheat-anchor">
      <button
        type="button"
        className={"lm-cheat-btn" + (open ? " open" : "")}
        aria-expanded={open}
        aria-controls="lm-role-cheatsheet"
        onClick={() => {
          sound.playClack(1.1);
          setOpen((o) => !o);
        }}
      >
        📜 {vi ? "Bảng 6 Vai" : "6 Roles"}
      </button>

      {open ? (
        <aside
          id="lm-role-cheatsheet"
          className="lm-cheat-popover"
          aria-label={vi ? "Bảng tra nhanh 6 vai Coup" : "Coup 6-Role Quick Reference"}
        >
          <header className="lm-cheat-head">
            <strong>📜 {vi ? "Tra nhanh 6 Vai" : "6-Role Reference"}</strong>
            <button
              type="button"
              className="lm-cheat-close"
              aria-label={vi ? "Đóng bảng 6 vai" : "Close role sheet"}
              onClick={() => setOpen(false)}
            >
              <X size={15} />
            </button>
          </header>

          <ul className="lm-cheat-list">
            {ALL_ROYAL_ROLES.map((id) => {
              const r = royal(id, locale);
              const enabled = view.roles.includes(id);
              const held = view.hand.some((c) => c.role === id);
              return (
                <li key={id} className={"lm-cheat-item" + (held ? " held" : "") + (!enabled ? " off" : "")}>
                  <div className="lm-cheat-top">
                    <span>
                      <span aria-hidden="true">{r.emoji}</span> <b>{r.label}</b>
                    </span>
                    <span className="lm-cheat-tag">{r.actionTag}</span>
                  </div>
                  <p>{r.hint}</p>
                  {held ? (
                    <em className="lm-cheat-own">{vi ? "✓ Có trên tay" : "✓ In your hand"}</em>
                  ) : !enabled ? (
                    <em className="lm-cheat-disabled">{vi ? "Tắt ở ván này" : "Off in this match"}</em>
                  ) : null}
                </li>
              );
            })}
          </ul>

          <footer className="lm-cheat-foot">
            <span>🪙 {vi ? "Thu +1◉: luôn an toàn" : "Income +1◉: always safe"}</span>
            <span>💥 {vi ? `Đảo chính −${view.price}◉: không thể chặn` : `Coup −${view.price}◉: unblockable`}</span>
          </footer>
        </aside>
      ) : null}
    </div>
  );
}
