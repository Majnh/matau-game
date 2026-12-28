import type { SwirlMood } from "../shaders/BalatroCrtBackdrop";

/**
 * Procedural Hypnotic 7/4 Chill-Synthwave / Rhodes Electric Piano BGM Engine.
 * Follows audio-design skill: dedicated Music GainBus (squared slider curve, true mute at 0),
 * low-pass filter ducking in Shop, deeper bass tension on Boss Blinds, and tab-visibility pause.
 */
const CHORDS: readonly (readonly number[])[] = [
  [130.81, 196.0, 233.08, 293.66, 311.13], // Cm9
  [174.61, 207.65, 261.63, 311.13, 392.0], // Fm9
  [116.54, 220.0, 277.18, 349.23, 392.0],  // Bb13
  [155.56, 233.08, 293.66, 349.23, 392.0], // Ebmaj9
  [103.83, 207.65, 246.94, 311.13, 369.99],// Abmaj7#11
  [98.0, 185.0, 233.08, 293.66, 311.13],   // Gm7
];

// 7/4 hypnotic arpeggio pattern (14 eighth-note steps per bar)
const ARP_IDX = [0, 1, 2, 4, 3, 2, 1, 3, 4, 2, 1, 2, 3, 1] as const;
const STEP_SEC = 0.275;

class BalatroBgmEngine {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private volume01 = 0.5;
  private mood: SwirlMood = "gate";
  private timer = 0;
  private nextNoteTime = 0;
  private step = 0;
  private active = false;
  private boundUnlock = false;

  setVolume(percent: number) {
    const g = Math.max(0, Math.min(100, percent)) / 100;
    this.volume01 = g;
    if (this.musicBus && this.ctx) {
      const linear = g <= 0.001 ? 0 : g * g * 0.22;
      this.musicBus.gain.setTargetAtTime(linear, this.ctx.currentTime, 0.06);
    }
    if (g <= 0.001) this.stopScheduler();
    else if (this.active) this.startScheduler();
  }

  setMood(mood: SwirlMood) {
    this.mood = mood;
    if (!this.filter || !this.ctx) return;
    const cutoff = mood === "shop" ? 880 : mood === "gameover" ? 520 : mood === "boss" ? 1450 : 2100;
    this.filter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.32);
  }

  mount() {
    this.active = true;
    if (typeof window === "undefined" || this.boundUnlock) return;
    this.boundUnlock = true;
    const unlock = () => {
      if (this.active && this.volume01 > 0.001) this.startScheduler();
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.stopScheduler();
      else if (this.active && this.volume01 > 0.001) this.startScheduler();
    });
  }

  unmount() {
    this.active = false;
    this.stopScheduler();
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === "undefined" || this.volume01 <= 0.001) return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = "lowpass";
      this.filter.frequency.value = 1950;
      this.filter.Q.value = 0.7;
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.volume01 * this.volume01 * 0.22;
      this.filter.connect(this.musicBus);
      this.musicBus.connect(this.ctx.destination);
      this.setMood(this.mood);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private startScheduler() {
    const ctx = this.ensureGraph();
    if (!ctx || this.timer) return;
    this.nextNoteTime = Math.max(ctx.currentTime + 0.05, this.nextNoteTime);
    if (this.nextNoteTime > ctx.currentTime + 1) this.nextNoteTime = ctx.currentTime + 0.05;
    this.timer = window.setInterval(() => this.scheduleTick(), 80);
  }

  private stopScheduler() {
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = 0;
    }
  }

  private scheduleTick() {
    const ctx = this.ctx;
    if (!ctx || !this.filter || ctx.state !== "running" || this.volume01 <= 0.001) return;
    while (this.nextNoteTime < ctx.currentTime + 0.24) {
      this.scheduleStep(this.step, this.nextNoteTime);
      this.nextNoteTime += STEP_SEC;
      this.step = (this.step + 1) % (CHORDS.length * 14);
    }
  }

  private scheduleStep(step: number, when: number) {
    const ctx = this.ctx;
    const dst = this.filter;
    if (!ctx || !dst) return;
    const bar = Math.floor(step / 14) % CHORDS.length;
    const beatInBar = step % 14;
    const chord = CHORDS[bar]!;

    // Warm Rhodes pad chord on beat 0 and beat 8 of the 7/4 bar
    if (beatInBar === 0 || beatInBar === 8) {
      const dur = (beatInBar === 0 ? 8 : 6) * STEP_SEC;
      this.voice(chord[0]! * (this.mood === "boss" ? 0.5 : 1), when, dur, "sine", 0.24);
      this.voice(chord[2]!, when, dur * 0.9, "triangle", 0.11, 4);
      this.voice(chord[3]!, when, dur * 0.9, "sine", 0.1, -4);
    }

    // Dreamy tape-chorus arpeggio bell
    const noteFreq = chord[ARP_IDX[beatInBar]!]!;
    this.voice(noteFreq * 2, when, STEP_SEC * 1.45, "sine", 0.085, 5);
    if (this.mood === "boss" && beatInBar % 2 === 0) {
      this.voice(chord[0]!, when, STEP_SEC * 0.7, "triangle", 0.16);
    }
  }

  private voice(freq: number, when: number, dur: number, type: OscillatorType, amp: number, detune = 0) {
    const ctx = this.ctx;
    const dst = this.filter;
    if (!ctx || !dst) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    if (detune) osc.detune.setValueAtTime(detune, when);
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(amp, when + 0.022);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(env);
    env.connect(dst);
    osc.start(when);
    osc.stop(when + dur + 0.03);
  }
}

export const balatroBgm = new BalatroBgmEngine();
