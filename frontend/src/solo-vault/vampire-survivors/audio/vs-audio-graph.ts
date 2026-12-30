export interface VsAudioGraph {
  ctx: AudioContext;
  musicBus: GainNode;
  musicDuckBus: GainNode;
  sfxBus: GainNode;
  noiseBuf: AudioBuffer;
}

export function createVsAudioGraph(bgmVol01: number, sfxVol01: number): VsAudioGraph | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  const ctx = new Ctor();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.18;
  limiter.connect(ctx.destination);

  const musicDuckBus = ctx.createGain();
  musicDuckBus.gain.value = 1;
  musicDuckBus.connect(limiter);

  const musicBus = ctx.createGain();
  musicBus.gain.value = bgmVol01 <= 0.001 ? 0 : bgmVol01 * bgmVol01 * 0.28;
  musicBus.connect(musicDuckBus);

  const sfxBus = ctx.createGain();
  sfxBus.gain.value = sfxVol01 <= 0.001 ? 0 : sfxVol01 * sfxVol01 * 0.85;
  sfxBus.connect(limiter);

  // Deterministic LCG white noise buffer
  const len = Math.floor(ctx.sampleRate * 0.4);
  const noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = noiseBuf.getChannelData(0);
  let seed = 0x51a7c3d1;
  for (let i = 0; i < len; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    ch[i] = (seed / 4294967296) * 2 - 1;
  }

  return { ctx, musicBus, musicDuckBus, sfxBus, noiseBuf };
}

export function scheduleTone(
  ctx: AudioContext,
  dst: GainNode,
  freq: number,
  when: number,
  dur: number,
  type: OscillatorType,
  amp: number,
  endFreq?: number,
): void {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), when + dur);
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(amp, when + 0.007);
  env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(env);
  env.connect(dst);
  osc.start(when);
  osc.stop(when + dur + 0.02);
}

export function scheduleNoise(
  graph: VsAudioGraph,
  dst: GainNode,
  when: number,
  dur: number,
  cutoff: number,
  amp: number,
): void {
  const src = graph.ctx.createBufferSource();
  src.buffer = graph.noiseBuf;
  const filter = graph.ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(cutoff, when);
  const env = graph.ctx.createGain();
  env.gain.setValueAtTime(amp, when);
  env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  src.connect(filter);
  filter.connect(env);
  env.connect(dst);
  src.start(when);
  src.stop(when + dur + 0.02);
}
