export interface VsMoveVector {
  dx: number;
  dy: number;
}

export interface VsKeyFlags {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export interface VsAnalogStick {
  active: boolean;
  dx: number;
  dy: number;
}

export interface VsInputOptions {
  onPauseToggle?: () => void;
  mouseDeadzonePx?: number;
  mouseMaxRadiusPx?: number;
}

export function normalizeMoveVector(dx: number, dy: number, out: VsMoveVector): VsMoveVector {
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.000001) {
    out.dx = 0;
    out.dy = 0;
    return out;
  }
  if (lenSq > 1) {
    const inv = 1 / Math.sqrt(lenSq);
    out.dx = dx * inv;
    out.dy = dy * inv;
  } else {
    out.dx = dx;
    out.dy = dy;
  }
  return out;
}

/**
 * Pure deterministic input combiner: Touch Joystick > Mouse Drag > Keyboard (WASD + Arrows).
 * Mutates `out` to guarantee zero per-frame allocations.
 */
export function resolveMoveVector(
  keys: VsKeyFlags,
  mouseDrag: VsAnalogStick,
  touchStick: VsAnalogStick,
  out: VsMoveVector,
): VsMoveVector {
  if (touchStick.active) {
    return normalizeMoveVector(touchStick.dx, touchStick.dy, out);
  }
  if (mouseDrag.active) {
    return normalizeMoveVector(mouseDrag.dx, mouseDrag.dy, out);
  }
  const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  return normalizeMoveVector(kx, ky, out);
}

/**
 * Cross-platform input controller:
 * - PC: simultaneous WASD + Arrow keys + hold Left Mouse Button drag (360° analog), Esc/P pause.
 * - Mobile: accepts live vector from VsVirtualJoystick.
 * Safe to import in headless Node tests (DOM listeners only attach when `attach()` is called).
 */
export class VsInputController {
  private readonly keys: VsKeyFlags = { up: false, down: false, left: false, right: false };
  private readonly mouseDrag: VsAnalogStick = { active: false, dx: 0, dy: 0 };
  private readonly touchStick: VsAnalogStick = { active: false, dx: 0, dy: 0 };
  private readonly outVec: VsMoveVector = { dx: 0, dy: 0 };

  private mouseAnchorX = 0;
  private mouseAnchorY = 0;
  private surface: HTMLElement | null = null;
  private attached = false;
  private readonly deadzone: number;
  private readonly maxRadius: number;
  private onPauseToggle?: () => void;

  constructor(options: VsInputOptions = {}) {
    this.onPauseToggle = options.onPauseToggle;
    this.deadzone = options.mouseDeadzonePx ?? 6;
    this.maxRadius = options.mouseMaxRadiusPx ?? 48;
  }

  setPauseHandler(handler?: () => void): void {
    this.onPauseToggle = handler;
  }

  setTouchVector(dx: number, dy: number, active: boolean): void {
    this.touchStick.active = active;
    this.touchStick.dx = active ? dx : 0;
    this.touchStick.dy = active ? dy : 0;
  }

  getMoveVector(target: VsMoveVector = this.outVec): VsMoveVector {
    return resolveMoveVector(this.keys, this.mouseDrag, this.touchStick, target);
  }

  clearAll(): void {
    this.keys.up = false;
    this.keys.down = false;
    this.keys.left = false;
    this.keys.right = false;
    this.mouseDrag.active = false;
    this.mouseDrag.dx = 0;
    this.mouseDrag.dy = 0;
    this.touchStick.active = false;
    this.touchStick.dx = 0;
    this.touchStick.dy = 0;
  }

  attach(surface: HTMLElement | null): void {
    if (typeof window === "undefined") return;
    this.detach();
    this.surface = surface;
    this.attached = true;
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
    document.addEventListener("visibilitychange", this.handleVisibility);
    if (surface) {
      surface.addEventListener("mousedown", this.handleMouseDown);
      window.addEventListener("mousemove", this.handleMouseMove);
      window.addEventListener("mouseup", this.handleMouseUp);
    }
  }

  detach(): void {
    if (!this.attached || typeof window === "undefined") return;
    this.attached = false;
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    document.removeEventListener("visibilitychange", this.handleVisibility);
    if (this.surface) {
      this.surface.removeEventListener("mousedown", this.handleMouseDown);
      window.removeEventListener("mousemove", this.handleMouseMove);
      window.removeEventListener("mouseup", this.handleMouseUp);
    }
    this.surface = null;
    this.clearAll();
  }

  private setKey(code: string, pressed: boolean): boolean {
    switch (code) {
      case "KeyW":
      case "ArrowUp":
        this.keys.up = pressed;
        return true;
      case "KeyS":
      case "ArrowDown":
        this.keys.down = pressed;
        return true;
      case "KeyA":
      case "ArrowLeft":
        this.keys.left = pressed;
        return true;
      case "KeyD":
      case "ArrowRight":
        this.keys.right = pressed;
        return true;
      default:
        return false;
    }
  }

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if ((e.code === "Escape" || e.code === "KeyP") && !e.repeat) {
      e.preventDefault();
      this.onPauseToggle?.();
      return;
    }
    if (this.setKey(e.code, true)) {
      if (e.code.startsWith("Arrow")) e.preventDefault();
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    this.setKey(e.code, false);
  };

  private readonly handleMouseDown = (e: MouseEvent): void => {
    if (e.button !== 0) return;
    this.mouseDrag.active = true;
    this.mouseDrag.dx = 0;
    this.mouseDrag.dy = 0;
    this.mouseAnchorX = e.clientX;
    this.mouseAnchorY = e.clientY;
  };

  private readonly handleMouseMove = (e: MouseEvent): void => {
    if (!this.mouseDrag.active) return;
    const rawX = e.clientX - this.mouseAnchorX;
    const rawY = e.clientY - this.mouseAnchorY;
    const dist = Math.hypot(rawX, rawY);
    if (dist < this.deadzone) {
      this.mouseDrag.dx = 0;
      this.mouseDrag.dy = 0;
      return;
    }
    const followLimit = this.maxRadius * 1.65;
    if (dist > followLimit) {
      const pull = (dist - followLimit) / dist;
      this.mouseAnchorX += rawX * pull;
      this.mouseAnchorY += rawY * pull;
    }
    const mag = Math.min(1, (dist - this.deadzone) / Math.max(1, this.maxRadius - this.deadzone));
    this.mouseDrag.dx = (rawX / dist) * mag;
    this.mouseDrag.dy = (rawY / dist) * mag;
  };

  private readonly handleMouseUp = (e: MouseEvent): void => {
    if (e.button !== 0) return;
    this.mouseDrag.active = false;
    this.mouseDrag.dx = 0;
    this.mouseDrag.dy = 0;
  };

  private readonly handleBlur = (): void => {
    this.clearAll();
  };

  private readonly handleVisibility = (): void => {
    if (document.hidden) this.clearAll();
  };
}
