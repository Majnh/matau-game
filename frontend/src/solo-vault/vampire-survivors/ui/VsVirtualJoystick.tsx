import { useEffect, useRef } from "react";

export interface VsVirtualJoystickProps {
  /** Called with normalized 360° vector (-1..1) and active state on pointer drag. */
  onChange: (dx: number, dy: number, active: boolean) => void;
  /** Whether touch capture is enabled (set false when modal is open). */
  enabled?: boolean;
  /** Whether to draw the translucent ring + thumb knob while touching. */
  showVisual?: boolean;
  /** Maximum thumb travel radius in CSS pixels. */
  maxRadius?: number;
  /** Deadzone radius in CSS pixels. */
  deadzone?: number;
}

/**
 * Mobile Floating Virtual Joystick (iPhone portrait & landscape).
 * Appears dynamically at the exact finger touch position, locks page scroll (`touch-action: none`),
 * and drives visual transforms directly via refs for zero React re-renders during 60 FPS movement.
 */
export function VsVirtualJoystick({
  onChange,
  enabled = true,
  showVisual = true,
  maxRadius = 54,
  deadzone = 6,
}: VsVirtualJoystickProps) {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const cbRef = useRef(onChange);
  cbRef.current = onChange;

  useEffect(() => {
    if (enabled) return;
    activePointerId.current = null;
    if (ringRef.current) ringRef.current.style.opacity = "0";
    if (knobRef.current) knobRef.current.style.transform = "translate3d(-50%, -50%, 0)";
    cbRef.current(0, 0, false);
  }, [enabled]);

  useEffect(() => {
    const zone = zoneRef.current;
    if (!zone) return;

    const hideVisual = () => {
      if (ringRef.current) ringRef.current.style.opacity = "0";
      if (knobRef.current) knobRef.current.style.transform = "translate3d(-50%, -50%, 0)";
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!enabled) return;
      // Only claim touch/pen pointers here; PC mouse drag is handled cleanly by VsInputController
      if (e.pointerType === "mouse") return;
      if (activePointerId.current !== null) return;
      activePointerId.current = e.pointerId;
      try {
        zone.setPointerCapture(e.pointerId);
      } catch {
        /* ignore synthetic pointer events */
      }

      const rect = zone.getBoundingClientRect();
      const ox = e.clientX - rect.left;
      const oy = e.clientY - rect.top;
      originRef.current.x = ox;
      originRef.current.y = oy;

      if (showVisual && ringRef.current && knobRef.current) {
        ringRef.current.style.transform = `translate3d(${Math.round(ox)}px, ${Math.round(oy)}px, 0) translate(-50%, -50%)`;
        ringRef.current.style.opacity = "1";
        knobRef.current.style.transform = "translate3d(-50%, -50%, 0)";
      }
      cbRef.current(0, 0, true);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointerId.current !== e.pointerId) return;
      const rect = zone.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const rawX = cx - originRef.current.x;
      const rawY = cy - originRef.current.y;
      const dist = Math.hypot(rawX, rawY);

      const clampedDist = Math.min(dist, maxRadius);
      const nx = dist > 0.001 ? rawX / dist : 0;
      const ny = dist > 0.001 ? rawY / dist : 0;

      if (showVisual && knobRef.current) {
        const kx = Math.round(nx * clampedDist);
        const ky = Math.round(ny * clampedDist);
        knobRef.current.style.transform = `translate3d(calc(-50% + ${kx}px), calc(-50% + ${ky}px), 0)`;
      }

      if (dist < deadzone) {
        cbRef.current(0, 0, true);
        return;
      }
      const mag = Math.min(1, (dist - deadzone) / Math.max(1, maxRadius - deadzone));
      cbRef.current(nx * mag, ny * mag, true);
    };

    const endTouch = (e: PointerEvent) => {
      if (activePointerId.current !== e.pointerId) return;
      activePointerId.current = null;
      hideVisual();
      cbRef.current(0, 0, false);
    };

    zone.addEventListener("pointerdown", onPointerDown);
    zone.addEventListener("pointermove", onPointerMove);
    zone.addEventListener("pointerup", endTouch);
    zone.addEventListener("pointercancel", endTouch);
    zone.addEventListener("lostpointercapture", endTouch);

    return () => {
      zone.removeEventListener("pointerdown", onPointerDown);
      zone.removeEventListener("pointermove", onPointerMove);
      zone.removeEventListener("pointerup", endTouch);
      zone.removeEventListener("pointercancel", endTouch);
      zone.removeEventListener("lostpointercapture", endTouch);
      hideVisual();
    };
  }, [enabled, showVisual, maxRadius, deadzone]);

  return (
    <div
      ref={zoneRef}
      className="vs-joystick-zone"
      style={{ pointerEvents: enabled ? "auto" : "none" }}
      aria-hidden="true"
    >
      <div
        ref={ringRef}
        className="vs-joystick-ring"
        style={{ width: maxRadius * 2, height: maxRadius * 2, opacity: 0 }}
      >
        <div ref={knobRef} className="vs-joystick-knob" />
      </div>
    </div>
  );
}
