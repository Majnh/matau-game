import { useRef, useState, type CSSProperties, type PointerEvent } from "react";

interface TouchDragState {
  id: number;
  dx: number;
  overId: number | null;
}

/**
 * Touch/pen horizontal drag-to-reorder for Balatro Mobile cards & Jokers.
 * Short taps (< 12px) pass through to normal onClick selection; drags slide the card and reorder on release.
 */
export function useTouchReorder(
  group: string,
  ids: number[],
  onReorder: (nextIds: number[]) => void,
  disabled = false
) {
  const [drag, setDrag] = useState<TouchDragState | null>(null);
  const metaRef = useRef<{ id: number; startX: number; dragging: boolean; pointerId: number } | null>(null);
  const suppressUntilRef = useRef(0);

  const shouldSuppressClick = () => Date.now() < suppressUntilRef.current;

  const findOverId = (clientX: number, clientY: number): number | null => {
    const els = document.elementsFromPoint(clientX, clientY);
    for (const el of els) {
      const node = (el as HTMLElement).closest?.(`[data-reorder-group="${group}"]`) as HTMLElement | null;
      if (node?.dataset.reorderId) {
        const parsed = Number(node.dataset.reorderId);
        if (Number.isFinite(parsed)) return parsed;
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
        if (disabled || locked || e.pointerType === "mouse") return;
        metaRef.current = { id, startX: e.clientX, dragging: false, pointerId: e.pointerId };
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const m = metaRef.current;
        if (!m || m.id !== id || m.pointerId !== e.pointerId) return;
        const dx = e.clientX - m.startX;
        if (!m.dragging && Math.abs(dx) >= 12) {
          m.dragging = true;
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        }
        if (m.dragging) {
          const overId = findOverId(e.clientX, e.clientY);
          setDrag({ id, dx, overId });
        }
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => {
        const m = metaRef.current;
        if (!m || m.id !== id || m.pointerId !== e.pointerId) return;
        metaRef.current = null;
        if (m.dragging) {
          suppressUntilRef.current = Date.now() + 260;
          const targetId = findOverId(e.clientX, e.clientY);
          setDrag(null);
          if (targetId !== null && targetId !== id) {
            const next = [...ids];
            const from = next.indexOf(id);
            const to = next.indexOf(targetId);
            if (from >= 0 && to >= 0) {
              next.splice(from, 1);
              next.splice(to, 0, id);
              onReorder(next);
            }
          }
        }
      },
      onPointerCancel: () => {
        metaRef.current = null;
        setDrag(null);
      },
    };

    return { handlers, style, isDragging };
  };

  return { bindItem, shouldSuppressClick, activeId: drag?.id ?? null };
}
