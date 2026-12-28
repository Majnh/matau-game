import { useRef, useState, type CSSProperties, type PointerEvent } from "react";

interface DragState {
  id: number;
  dx: number;
  overId: number | null;
}

const DRAG_THRESHOLD_PX = 16;

/**
 * Unified Mouse + Touch pointer drag-to-reorder & instant tap detector for Balatro cards/Jokers.
 * - Replaces native HTML5 `draggable` so rapid mouse clicks (< 16px drift) are NEVER swallowed.
 * - Fires `onTap(id)` immediately on `pointerup` with zero click-synthesis or cooldown lag.
 * - Dragging horizontally >= 16px glides the card and reorders cleanly on release.
 */
export function useTouchReorder(
  group: string,
  ids: number[],
  onReorder: (nextIds: number[]) => void,
  disabled = false,
  onTap?: (id: number) => void
) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const metaRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    dragging: boolean;
    locked: boolean;
    pointerId: number;
  } | null>(null);

  const findOverId = (clientX: number, clientY: number, draggedId: number): number | null => {
    const els = document.elementsFromPoint(clientX, clientY);
    for (const el of els) {
      const node = (el as HTMLElement).closest?.(`[data-reorder-group="${group}"]`) as HTMLElement | null;
      if (node?.dataset.reorderId) {
        const parsed = Number(node.dataset.reorderId);
        if (Number.isFinite(parsed) && parsed !== draggedId) return parsed;
      }
    }
    return null;
  };

  const bindItem = (id: number, locked = false) => {
    const isDragging = drag?.id === id;
    const isOver = drag !== null && drag.id !== id && drag.overId === id;

    const style: CSSProperties | undefined = isDragging
      ? { transform: `translate3d(${drag.dx}px, -10px, 0) scale(1.06)`, zIndex: 80, transition: "none" }
      : isOver
      ? { outline: "2px solid #009dff", outlineOffset: "2px", borderRadius: "8px" }
      : undefined;

    const handlers = {
      "data-reorder-group": group,
      "data-reorder-id": String(id),
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        const target = e.target as Element | null;
        if (target?.closest("button[data-solo-action-btn]")) return;
        metaRef.current = { id, startX: e.clientX, startY: e.clientY, dragging: false, locked, pointerId: e.pointerId };
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const m = metaRef.current;
        if (!m || m.id !== id || m.pointerId !== e.pointerId || disabled || m.locked) return;
        const dx = e.clientX - m.startX;
        const dy = e.clientY - m.startY;
        if (!m.dragging && Math.abs(dx) >= DRAG_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 0.9) {
          m.dragging = true;
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        }
        if (m.dragging) {
          setDrag({ id, dx, overId: findOverId(e.clientX, e.clientY, id) });
        }
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => {
        const m = metaRef.current;
        if (!m || m.id !== id || m.pointerId !== e.pointerId) return;
        metaRef.current = null;
        if (m.dragging) {
          const targetId = findOverId(e.clientX, e.clientY, id);
          setDrag(null);
          if (targetId !== null) {
            const next = [...ids];
            const from = next.indexOf(id);
            const to = next.indexOf(targetId);
            if (from >= 0 && to >= 0) {
              next.splice(from, 1);
              next.splice(to, 0, id);
              onReorder(next);
            }
          }
        } else if (onTap) {
          onTap(id);
        }
      },
      onPointerCancel: () => {
        metaRef.current = null;
        setDrag(null);
      },
    };

    return { handlers, style, isDragging };
  };

  return { bindItem, activeId: drag?.id ?? null };
}
