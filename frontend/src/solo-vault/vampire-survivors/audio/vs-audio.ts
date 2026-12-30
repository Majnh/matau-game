import type { VsPrefs } from "../../../contracts/vampire-survivors";
import { createVsAudioGraph, scheduleNoise, scheduleTone, type VsAudioGraph } from "./vs-audio-graph";
import {
  BGM_STEP_SEC,
  CHEST_1_NOTES,
  CHEST_3_NOTES,
  CHEST_5_PENTA_NOTES,
  GEM_CHIME_SCALE,
  GOTHIC_BASS,
  GOTHIC_CHORDS,
  GOTHIC_LEAD,
} from "./vs-bgm-data";

/**
 * 100% WebAudio Retro Gothic Audio Engine (0 external audio files, deterministic synthesis).
 * Separate BGM/SFX squared-curve volume buses with automatic music ducking on fanfares.
 */
export class VsAudioEngine {
  private graph: VsAudioGraph | null = null;
  private bgmVol = 0.65;
  private sfxVol = 0.8;
  private bgmRunning = false;
  private schedulerId = 0;
  private nextStepTime = 0;
  private stepIdx = 0;
  private boundUnlock = false;

  private gemStreak = 0;
  private lastGemMs = 0;
  private lastHitMs = 0;
  private hitCounter = 0;

  applyPrefs(prefs: Pick<VsPrefs, "bgmVolume" | "sfxVolume">): void {
    this.setBgmVolume(prefs.bgmVolume);
    this.setSfxVolume(prefs.sfxVolume);
  }

  setBgmVolume(percent: number): void {
    const g = Math.max(0, Math.min(100, percent)) / 100;
    this.bgmVol = g;
    if (this.graph) {
      const linear = g <= 0.001 ? 0 : g * g * 0.28;
      this.graph.musicBus.gain.setTargetAtTime(linear, this.graph.ctx.currentTime, 0.05);
    }
    if (g <= 0.001) this.stopScheduler();
    else if (this.bgmRunning) this.startScheduler();
  }

  setSfxVolume(percent: number): void {
    const g = Math.max(0, Math.min(100, percent)) / 100;
    this.sfxVol = g;
    if (this.graph) {
      const linear = g <= 0.001 ? 0 : g * g * 0.85;
      this.graph.sfxBus.gain.setTargetAtTime(linear, this.graph.ctx.currentTime, 0.03);
    }
  }

  mountBgm(): void {
    this.bgmRunning = true;
    if (typeof window === "undefined") return;
    if (!this.boundUnlock) {
      this.boundUnlock = true;
      const unlock = () => {
        this.ensureGraph();
        if (this.bgmRunning && this.bgmVol > 0.001) this.startScheduler();
      };
      window.addEventListener("pointerdown", unlock, { passive: true });
      window.addEventListener("keydown", unlock, { passive: true });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) this.stopScheduler();
        else if (this.bgmRunning && this.bgmVol > 0.001) this.startScheduler();
      });
    }
    if (this.bgmVol > 0.001) this.startScheduler();
  }

  stopBgm(): void {
    this.bgmRunning = false;
    this.stopScheduler();
  }

  resetStreaks(): void {
    this.gemStreak = 0;
    this.lastGemMs = 0;
    this.lastHitMs = 0;
  }

  duckBgm(durationSec: number): void {
    if (!this.graph) return;
    const now = this.graph.ctx.currentTime;
    const duck = this.graph.musicDuckBus.gain;
    duck.cancelScheduledValues(now);
    duck.setTargetAtTime(0.24, now, 0.04);
    duck.setTargetAtTime(1.0, now + durationSec, 0.22);
  }

  /** Pitch-ascending XP Gem chime: C5 -> D5 -> E5 -> G5 -> A5 -> C6 */
  playGemPickup(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastGemMs < 28) return;
    this.gemStreak = nowMs - this.lastGemMs < 450 ? Math.min(GEM_CHIME_SCALE.length - 1, this.gemStreak + 1) : 0;
    this.lastGemMs = nowMs;
    const freq = GEM_CHIME_SCALE[this.gemStreak] ?? GEM_CHIME_SCALE[0];
    this.sfxTone(freq, 0.075, "triangle", 0.24, freq * 1.02);
    this.sfxTone(freq * 2, 0.045, "sine", 0.1, undefined, 0.015);
  }

  /** Throttled crisp hit/slash tick so 50 simultaneous hits never distort. */
  playHitTick(crit = false): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHitMs < 38) return;
    this.lastHitMs = nowMs;
    const jitter = 0.94 + (this.hitCounter++ % 5) * 0.03;
    if (crit) {
      this.sfxTone(520 * jitter, 0.065, "square", 0.19, 260);
      this.sfxTone(1040 * jitter, 0.05, "triangle", 0.14, 780);
    } else {
      this.sfxTone(240 * jitter, 0.042, "triangle", 0.18, 105);
    }
  }

  playTorchBreak(): void {
    this.sfxNoise(0.11, 1400, 0.24);
    this.sfxTone(340, 0.07, "square", 0.16, 150);
  }

  playCoinPickup(): void {
    this.sfxTone(987.77, 0.06, "square", 0.16);
    this.sfxTone(1318.51, 0.12, "square", 0.18, undefined, 0.055);
  }

  playPlayerHurt(): void {
    this.sfxTone(160, 0.14, "sawtooth", 0.28, 72);
    this.sfxNoise(0.09, 520, 0.2);
  }

  playLevelUp(): void {
    this.duckBgm(0.95);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < notes.length; i++) {
      const f = notes[i]!;
      this.sfxTone(f, 0.18, "square", 0.17, f * 1.005, i * 0.075);
      this.sfxTone(f * 0.5, 0.18, "triangle", 0.15, undefined, i * 0.075);
    }
  }

  playRevival(): void {
    this.duckBgm(1.4);
    this.sfxTone(92, 0.42, "sawtooth", 0.34, 38);
    this.sfxNoise(0.32, 850, 0.28);
    [440, 554.37, 659.25, 880, 1174.66].forEach((f, idx) => {
      this.sfxTone(f, 0.36, "triangle", 0.2, f * 1.02, 0.12 + idx * 0.09);
    });
  }

  playRosary(): void {
    this.sfxNoise(0.24, 2600, 0.24);
    this.sfxTone(880, 0.32, "sine", 0.24, 1760);
  }

  playOrologion(): void {
    this.sfxTone(1174.66, 0.18, "sine", 0.2, 587.33);
    this.sfxTone(587.33, 0.28, "triangle", 0.18, 293.66, 0.1);
  }

  playUiClick(): void {
    this.sfxTone(460, 0.04, "square", 0.12, 310);
  }

  /** 3 Treasure Chest Fanfares: 1-item, 3-item, and 5-item Penta Fanfare. */
  playChestFanfare(tier: 1 | 3 | 5): void {
    const notes = tier === 5 ? CHEST_5_PENTA_NOTES : tier === 3 ? CHEST_3_NOTES : CHEST_1_NOTES;
    this.duckBgm(tier === 5 ? 4.1 : tier === 3 ? 2.3 : 1.1);
    for (let i = 0; i < notes.length; i++) {
      const [freq, delay, dur] = notes[i]!;
      this.sfxTone(freq, dur, "square", tier === 5 ? 0.16 : 0.18, undefined, delay);
      this.sfxTone(freq * 0.5, dur, "triangle", 0.14, undefined, delay);
    }
    if (tier === 5) {
      for (let c = 0; c < 8; c++) {
        this.sfxTone(1568 + c * 95, 0.07, "sine", 0.12, undefined, 2.95 + c * 0.11);
      }
    }
  }

  private ensureGraph(): VsAudioGraph | null {
    if (!this.graph) this.graph = createVsAudioGraph(this.bgmVol, this.sfxVol);
    if (this.graph && this.graph.ctx.state === "suspended") {
      void this.graph.ctx.resume().catch(() => {});
    }
    return this.graph;
  }

  private startScheduler(): void {
    const g = this.ensureGraph();
    if (!g || this.schedulerId) return;
    this.nextStepTime = Math.max(g.ctx.currentTime + 0.04, this.nextStepTime);
    if (this.nextStepTime > g.ctx.currentTime + 0.8) this.nextStepTime = g.ctx.currentTime + 0.04;
    this.schedulerId = window.setInterval(() => this.pumpBgm(), 50);
  }

  private stopScheduler(): void {
    if (this.schedulerId) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = 0;
    }
  }

  private pumpBgm(): void {
    const g = this.graph;
    if (!g || g.ctx.state !== "running" || this.bgmVol <= 0.001) return;
    while (this.nextStepTime < g.ctx.currentTime + 0.18) {
      const s = this.stepIdx;
      const t = this.nextStepTime;
      const lead = GOTHIC_LEAD[s] ?? 0;
      const bass = GOTHIC_BASS[s] ?? 0;
      if (lead > 0) scheduleTone(g.ctx, g.musicBus, lead, t, BGM_STEP_SEC * 1.45, "square", 0.22);
      if (bass > 0) scheduleTone(g.ctx, g.musicBus, bass, t, BGM_STEP_SEC * 0.9, "triangle", 0.34);
      if (s % 8 === 0) {
        const chord = GOTHIC_CHORDS[(s >> 3) % GOTHIC_CHORDS.length]!;
        for (let i = 0; i < chord.length; i++) {
          scheduleTone(g.ctx, g.musicBus, chord[i]!, t, BGM_STEP_SEC * 6.5, "sawtooth", 0.065);
        }
      }
      if (s % 4 === 2) scheduleNoise(g, g.musicBus, t, 0.032, 5200, 0.07);
      this.nextStepTime += BGM_STEP_SEC;
      this.stepIdx = (this.stepIdx + 1) % GOTHIC_LEAD.length;
    }
  }

  private sfxTone(freq: number, dur: number, type: OscillatorType, amp: number, endFreq?: number, delay = 0): void {
    if (this.sfxVol <= 0.001) return;
    const g = this.ensureGraph();
    if (!g) return;
    scheduleTone(g.ctx, g.sfxBus, freq, g.ctx.currentTime + delay, dur, type, amp, endFreq);
  }

  private sfxNoise(dur: number, cutoff: number, amp: number): void {
    if (this.sfxVol <= 0.001) return;
    const g = this.ensureGraph();
    if (!g) return;
    scheduleNoise(g, g.sfxBus, g.ctx.currentTime, dur, cutoff, amp);
  }
}

export const vsAudio = new VsAudioEngine();
