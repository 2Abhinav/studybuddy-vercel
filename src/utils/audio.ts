export type MixerChannel = "rain" | "cafe" | "fire" | "brown";

const mixerState: {
  ctx: AudioContext | null;
  vols: Record<MixerChannel, number>;
  gains: Partial<Record<MixerChannel, GainNode>>;
} = {
  ctx: null,
  vols: { rain: 0, cafe: 0, fire: 0, brown: 0 },
  gains: {},
};

export function getMixerVolumes(): Record<MixerChannel, number> {
  return { ...mixerState.vols };
}

export function isMixerActive(): boolean {
  return Object.values(mixerState.vols).some((v) => v > 0);
}

export function setMixerChannel(ch: MixerChannel, val: number): Record<MixerChannel, number> {
  mixerState.vols[ch] = Number(val);
  if (!mixerState.ctx && mixerState.vols[ch] > 0) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const c = (mixerState.ctx = new AudioCtx());
    const makeNoise = (type: MixerChannel, freq: number, q: number) => {
      const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const out = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < buf.length; i++) {
        const w = Math.random() * 2 - 1;
        if (type === "brown") {
          last = (last + 0.03 * w) / 1.03;
          out[i] = Math.max(-1, Math.min(1, last * 5));
        } else if (type === "fire") {
          out[i] = Math.random() < 0.002 ? (Math.random() * 2 - 1) * 1.4 : w * 0.25;
        } else {
          out[i] = w * 0.6;
        }
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const flt = c.createBiquadFilter();
      flt.type = type === "brown" ? "lowpass" : "bandpass";
      flt.frequency.value = freq;
      if (q) flt.Q.value = q;
      const g = c.createGain();
      g.gain.value = 0;
      src.connect(flt);
      flt.connect(g);
      g.connect(c.destination);
      src.start();
      return g;
    };
    mixerState.gains = {
      rain: makeNoise("rain", 1150, 0.8),
      cafe: makeNoise("cafe", 520, 1.4),
      fire: makeNoise("fire", 900, 0.7),
      brown: makeNoise("brown", 320, 0.5),
    };
  }
  if (mixerState.ctx && mixerState.ctx.state === "suspended") {
    mixerState.ctx.resume().catch(() => {});
  }
  const gain = mixerState.gains[ch];
  if (gain) {
    gain.gain.value = (mixerState.vols[ch] / 100) * 0.55;
  }
  return getMixerVolumes();
}

export function playBellChime(equippedSound = "bell"): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const notes =
      equippedSound === "snd:crystal"
        ? [659.25, 830.61, 987.77]
        : equippedSound === "snd:retro"
          ? [440, 554.37, 659.25]
          : [523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
      g.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + i * 0.14 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.14 + 0.65);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.7);
    });
  } catch {}
}
