import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

/**
 * Smooth 60fps GPU 3D tilt physics for Balatro cards:
 * - Strictly mouse-only (`pointerType === "mouse"`) so touch taps NEVER leave stuck hover/zoom.
 * - Updates CSS custom properties directly via rAF (zero React re-renders while moving pointer!).
 * - Auto-dismisses tilt & hover whenever `selected` transitions `true -> false`.
 */
export function useHoverTilt(constrain = 5.4, selected = false) {
  const [hovered, setHovered] = useState(false);
  const elRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef(0);
  const suppressedRef = useRef(false);
  const prevSelectedRef = useRef(selected);

  const resetVars = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    const el = elRef.current;
    if (!el) return;
    el.style.setProperty("--tilt-rx", "0deg");
    el.style.setProperty("--tilt-ry", "0deg");
    el.style.setProperty("--glare-x", "50%");
    el.style.setProperty("--glare-y", "50%");
    el.style.setProperty("--soul-x", "0px");
    el.style.setProperty("--soul-y", "-1.5px");
  }, []);

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  useEffect(() => {
    if (prevSelectedRef.current && !selected) {
      suppressedRef.current = true;
      resetVars();
      setHovered(false);
    }
    prevSelectedRef.current = selected;
  }, [selected, resetVars]);

  const onPointerEnter = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    suppressedRef.current = false;
    setHovered(true);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || suppressedRef.current) return;
    if (!hovered) setHovered(true);
    const el = e.currentTarget;
    elRef.current = el;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const box = el.getBoundingClientRect();
      const w = Math.max(1, box.width);
      const h = Math.max(1, box.height);
      const normX = ((clientX - box.left) / w - 0.5) * 71;
      const normY = ((clientY - box.top) / h - 0.5) * 95;
      const rx = -normY / constrain;
      const ry = normX / constrain;
      const gx = Math.round(((clientX - box.left) / w) * 100);
      const gy = Math.round(((clientY - box.top) / h) * 100);
      el.style.setProperty("--tilt-rx", `${(rx * 0.42).toFixed(2)}deg`);
      el.style.setProperty("--tilt-ry", `${(ry * 0.42).toFixed(2)}deg`);
      el.style.setProperty("--glare-x", `${gx}%`);
      el.style.setProperty("--glare-y", `${gy}%`);
      el.style.setProperty("--soul-x", `${(ry * 0.32).toFixed(2)}px`);
      el.style.setProperty("--soul-y", `${(-rx * 0.32 - 2.5).toFixed(2)}px`);
    });
  };

  const onPointerLeave = () => {
    suppressedRef.current = false;
    resetVars();
    setHovered(false);
  };

  const buildTiltStyle = (liftPx = 0, baseRotateDeg = 0): CSSProperties => ({
    transform: hovered
      ? `translate3d(0, ${liftPx - 6}px, 0) perspective(94px) rotateX(var(--tilt-rx, 0deg)) rotateY(var(--tilt-ry, 0deg)) scale(1.07)`
      : `translate3d(0, ${liftPx}px, 0) rotate(${baseRotateDeg}deg)`,
    willChange: hovered || selected ? "transform" : undefined,
  });

  return {
    elRef,
    hovered,
    selectedOnTouch: selected && typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse), (hover: none)").matches,
    onPointerEnter,
    onPointerMove,
    onPointerLeave,
    buildTiltStyle,
  };
}
