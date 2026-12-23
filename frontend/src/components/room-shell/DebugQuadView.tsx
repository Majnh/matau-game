import { useState } from "react";
import { LogIn, Maximize2, Minimize2 } from "lucide-react";
import type { GameManifest, GameVisualTheme } from "../../contracts";
import { AVATAR_CATALOG } from "../../themes/master-theme";
import { getOrCreateGuestToken } from "../../utils/crypto-id";
import { ArcadeButton } from "../balatro-ui/ArcadeButton";
import { RoomShell } from "./RoomShell";

interface DebugQuadViewProps {
  roomCode: string;
  initialSlug: string;
  forceSandbox?: boolean;
  catalog: readonly GameManifest[];
  liveSlugs: ReadonlySet<string>;
  onThemeChange?: (theme: GameVisualTheme) => void;
  onExitAll: () => void;
}

const DEBUG_SLOTS = [
  { key: "debug_p1", defaultName: "P1 · Chủ Phòng", avatarId: AVATAR_CATALOG[5]!.id },
  { key: "debug_p2", defaultName: "P2 · Cáo Lửa", avatarId: AVATAR_CATALOG[2]!.id },
  { key: "debug_p3", defaultName: "P3 · Phù Thủy", avatarId: AVATAR_CATALOG[1]!.id },
  { key: "debug_p4", defaultName: "P4 · Thành Trì", avatarId: AVATAR_CATALOG[3]!.id },
] as const;

/**
 * `?debug=1` 4-Player Side-by-Side Split-Screen Mode.
 * Connects 4 distinct player identities into the same room simultaneously to test
 * Live Game Morphing, Seat Rename, Leave & Host Rejoin Approval, and Match Settlement!
 */
export function DebugQuadView({
  roomCode,
  initialSlug,
  forceSandbox = false,
  catalog,
  liveSlugs,
  onThemeChange,
  onExitAll,
}: DebugQuadViewProps) {
  const [focusedSlot, setFocusedSlot] = useState<string | null>(null);
  const [activeSlots, setActiveSlots] = useState<Record<string, boolean>>({
    debug_p1: true,
    debug_p2: true,
    debug_p3: true,
    debug_p4: true,
  });

  return (
    <div className="mx-auto w-full max-w-[1800px] px-3 pb-8 pt-2">
      <div className={`grid gap-3 ${focusedSlot ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2"}`}>
        {DEBUG_SLOTS.map((slot, idx) => {

          const connected = activeSlots[slot.key] ?? true;

          return (
            <section
              key={slot.key} hidden={!!focusedSlot && focusedSlot!==slot.key}
              className="overflow-hidden rounded-2xl border-2 border-[#364985] bg-[#090F22]/75 shadow-xl"
            >
              <header className="flex items-center justify-between border-b border-white/10 bg-[#121B3A] px-3 py-1.5">
                <span className="font-display text-xs font-bold text-[#FFD600]">
                  🖥️ VIEWPORT #{idx + 1} — {slot.defaultName}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={focusedSlot === slot.key ? "Restore 4-grid" : "Maximize viewport"}
                    onClick={() => setFocusedSlot(focusedSlot === slot.key ? null : slot.key)}
                    className="rounded-md bg-white/10 p-1 text-white hover:bg-white/20 cursor-pointer"
                  >
                    {focusedSlot === slot.key ? (
                      <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </header>

              {connected ? (
                <div className="max-h-[760px] overflow-y-auto">
                  <RoomShell
                    compact
                    roomCode={roomCode}
                    guestToken={getOrCreateGuestToken(slot.key)}
                    initialSlug={initialSlug}
                    profile={{ displayName: slot.defaultName, avatarId: slot.avatarId }}
                    forceSandbox={forceSandbox}
                    catalog={catalog}
                    liveSlugs={liveSlugs}
                    onThemeChange={idx === 0 ? onThemeChange : undefined}
                    onExitRoom={() => {
                      if (idx === 0) onExitAll();
                      else setActiveSlots((prev) => ({ ...prev, [slot.key]: false }));
                    }}
                  />
                </div>
              ) : (
                <div className="flex h-56 flex-col items-center justify-center gap-3 p-4 text-center">
                  <p className="text-xs text-white/75">
                    {slot.defaultName} exited room <strong className="text-[#FFD600]">{roomCode}</strong>.
                  </p>
                  <ArcadeButton
                    variant="orange"
                    size="sm"
                    icon={<LogIn className="h-4 w-4" aria-hidden="true" />}
                    onClick={() => setActiveSlots((prev) => ({ ...prev, [slot.key]: true }))}
                  >
                    Re-enter Room (Trigger Host Rejoin Approval)
                  </ArcadeButton>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}