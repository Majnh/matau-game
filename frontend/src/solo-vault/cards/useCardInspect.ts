import { useEffect } from "react";
import { create } from "zustand";

interface CardInspectState {
  activeKey: string | null;
  select: (key: string | null) => void;
  toggle: (key: string) => void;
  clear: () => void;
}

/**
 * Single source of truth for whichever Joker, Consumable, Shop item, Pack option,
 * or Skip Tag is currently tapped/clicked open on the Balatro board.
 */
export const useCardInspect = create<CardInspectState>((set) => ({
  activeKey: null,
  select: (key) => set({ activeKey: key }),
  toggle: (key) => set((s) => ({ activeKey: s.activeKey === key ? null : key })),
  clear: () => set((s) => (s.activeKey === null ? s : { activeKey: null })),
}));

/** Dismisses any active card/tag inspection when tapping/clicking outside or pressing Escape. */
export function useCardInspectDismiss(phaseKey: string) {
  useEffect(() => {
    useCardInspect.getState().clear();
  }, [phaseKey]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (useCardInspect.getState().activeKey === null) return;
      const target = e.target as Element | null;
      if (target?.closest("[data-solo-inspect-keep]")) return;
      useCardInspect.getState().clear();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") useCardInspect.getState().clear();
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
}
