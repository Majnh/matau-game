import type { ScoreStepEvent } from "../../contracts/solo";

class BalatroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterVolume = 0.75;
  private muted = false;

  setVolume(percent: number) {
    const clamped = Math.max(0, Math.min(100, percent)) / 100;
    this.masterVolume = clamped * clamped;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted || this.masterVolume <= 0.001) return null;
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    endFreq?: number,
    delay = 0
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    const peak = gainPeak * this.masterVolume;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private haptic(ms: number) {
    if (this.muted || typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
    try { navigator.vibrate(ms); } catch { /* ignore */ }
  }

  playButtonThock() {
    this.haptic(9);
    this.tone(215, 0.055, "triangle", 0.28, 98);
    this.tone(640, 0.024, "sine", 0.14, 340);
  }

  playCardSnap(selected: boolean) {
    this.haptic(selected ? 7 : 4);
    if (selected) {
      this.tone(430, 0.05, "triangle", 0.22, 690);
    } else {
      this.tone(360, 0.045, "triangle", 0.18, 220);
    }
  }

  playCoinClink(step = 0) {
    const pitch = 987.77 * Math.pow(1.045, Math.min(step, 10));
    this.tone(pitch, 0.06, "sine", 0.22);
    this.tone(pitch * 1.335, 0.11, "sine", 0.24, pitch * 1.36, 0.035);
  }

  playWipeWhoosh() {
    this.tone(180, 0.22, "triangle", 0.2, 420);
    this.tone(420, 0.22, "sine", 0.15, 160, 0.24);
  }

  playErrorBuzz() {
    this.haptic(18);
    this.tone(145, 0.14, "sawtooth", 0.24, 110);
    this.tone(130, 0.16, "sawtooth", 0.22, 95, 0.08);
  }

  playWinFanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone(f, 0.18, "triangle", 0.24, f * 1.01, idx * 0.085);
    });
  }

  playLossThud() {
    this.tone(196, 0.25, "sawtooth", 0.25, 110);
    this.tone(130.8, 0.4, "triangle", 0.28, 65.4, 0.18);
  }

  playScoreStep(stepIndex: number, kind: ScoreStepEvent["badgeKind"], speed: 1 | 2 | 4 = 1) {
    const pitchMult = Math.pow(2, Math.min(stepIndex, 28) * 0.062);
    const root = 293.66 * pitchMult;
    const durScale = 1 / Math.sqrt(speed);

    switch (kind) {
      case "chips":
        this.tone(root, 0.11 * durScale, "triangle", 0.26, root * 1.04);
        this.tone(root * 2, 0.07 * durScale, "sine", 0.12);
        break;
      case "debuff":
        this.tone(160, 0.11 * durScale, "sawtooth", 0.22, 115);
        break;
      case "mult":
        this.tone(root * 1.12, 0.13 * durScale, "sawtooth", 0.18, root * 1.18);
        this.tone(root * 1.5, 0.1 * durScale, "triangle", 0.16);
        break;
      case "xmult":
      case "balance":
        this.tone(root, 0.19 * durScale, "sawtooth", 0.22, root * 1.5);
        this.tone(root * 1.5, 0.19 * durScale, "triangle", 0.2, root * 2);
        break;
      case "money":
        this.playCoinClink(stepIndex);
        break;
      case "retrigger":
        this.tone(root * 0.85, 0.08 * durScale, "sine", 0.18, root * 1.25);
        break;
      case "shatter":
        this.playGlassShatter();
        break;
      case "blocked":
        this.playErrorBuzz();
        break;
      case "level":
        this.tone(523.25, 0.1 * durScale, "triangle", 0.22);
        this.tone(659.25, 0.1 * durScale, "triangle", 0.22, undefined, 0.07 * durScale);
        this.tone(783.99, 0.16 * durScale, "triangle", 0.26, undefined, 0.14 * durScale);
        break;
    }
  }

  playFlameBurst() {
    this.tone(110, 0.28, "sawtooth", 0.2, 70);
    this.tone(240, 0.24, "triangle", 0.18, 480);
  }

  playPackRip() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * 0.18);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const n = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
      data[i] = ((n - Math.floor(n)) * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(3600, ctx.currentTime + 0.18);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28 * this.masterVolume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    this.tone(523.25, 0.18, "triangle", 0.2, 783.99, 0.1);
  }

  playGlassShatter() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * 0.22);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const n = Math.sin(i * 45.164 + 19.13) * 29431.71;
      data[i] = ((n - Math.floor(n)) * 2 - 1) * Math.pow(1 - i / len, 1.8);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(2400, ctx.currentTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32 * this.masterVolume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    this.tone(1760, 0.09, "sine", 0.22, 880);
    this.tone(2349, 0.07, "sine", 0.18, 1174, 0.04);
  }
}

export const balatroSfx = new BalatroAudioEngine();
