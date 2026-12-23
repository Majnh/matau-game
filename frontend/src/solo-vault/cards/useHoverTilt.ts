import { useState, type CSSProperties, type MouseEvent } from "react";

/**
 * Authentic hoverCard.js 3D tilt physics:
 * `perspective(94px) rotateX(calcX deg) rotateY(calcY deg)` scaled proportionally
 * to the rendered card element size, plus dynamic drop shadow & glare coordinates.
 */
export function useHoverTilt(constrain = 5.4) {
  const [state, setState] = useState({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    hovered: false,
  });

  const onMouseMove = (e: MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const w = Math.max(1, box.width);
    const h = Math.max(1, box.height);
    // Normalize pointer delta to 71x95 base grid so perspective(94px) matches hoverCard.js 1:1
    const normX = ((e.clientX - box.left) / w - 0.5) * 71;
    const normY = ((e.clientY - box.top) / h - 0.5) * 95;
    const rx = -normY / constrain;
    const ry = normX / constrain;
    const gx = Math.round(((e.clientX - box.left) / w) * 100);
    const gy = Math.round(((e.clientY - box.top) / h) * 100);
    setState({ rx, ry, gx, gy, hovered: true });
  };

  const onMouseLeave = () => {
    setState({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });
  };

  const buildTiltStyle = (liftPx = 0, baseRotateDeg = 0): CSSProperties => ({
    transform: state.hovered
      ? `translateY(${liftPx - 6}px) perspective(94px) rotateX(${(state.rx * 0.42).toFixed(2)}deg) rotateY(${(state.ry * 0.42).toFixed(2)}deg) scale(1.08)`
      : `translateY(${liftPx}px) rotate(${baseRotateDeg}deg)`,
    ["--glare-x" as string]: `${state.gx}%`,
    ["--glare-y" as string]: `${state.gy}%`,
    ["--soul-x" as string]: state.hovered ? `${(state.ry * 0.32).toFixed(2)}px` : "0px",
    ["--soul-y" as string]: state.hovered ? `${(-state.rx * 0.32 - 2.5).toFixed(2)}px` : "-1.5px",
  });

  return {
    hovered: state.hovered,
    onMouseMove,
    onMouseLeave,
    buildTiltStyle,
  };
}
