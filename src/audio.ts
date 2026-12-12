// Schedule short phrases on the Web Audio clock, independent of render FPS.
let ctx: AudioContext | undefined,
  next = 0,
  beat = 0,
  bus: GainNode | undefined;
export function unlock() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      bus = ctx.createGain();
      bus.connect(ctx.destination);
    }
    void ctx.resume();
  } catch {}
}
function tone(
  freq: number,
  end: number,
  t: number,
  len: number,
  vol: number,
  type: OscillatorType,
  out: AudioNode,
) {
  if (!ctx || !vol) return;
  const osc = ctx.createOscillator(),
    gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(end, t + len);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.00001, t + len);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + len + 0.01);
}
export function effect(hz: number, len: number, volume: number) {
  if (!ctx) return;
  const t = ctx.currentTime,
    v = volume * 0.001;
  if (hz <= 200) {
    tone(hz, 34, t, len, v * 1.6, "triangle", ctx.destination);
    tone(
      hz * 2,
      55,
      t + 0.01,
      len * 0.8,
      v * 0.45,
      "sawtooth",
      ctx.destination,
    );
  } else if (hz === 660)
    tone(910, 260, t, 0.08, v * 0.35, "triangle", ctx.destination);
  else
    for (let i = 0; i < 3; i++)
      tone(
        hz * [0.5, 0.75, 1][i],
        hz * [0.5, 0.75, 1][i],
        t + i * 0.065,
        len * 0.75,
        v * 0.65,
        "sine",
        ctx.destination,
      );
}
const tune = [0, 7, 12, 15, 10, 7, 3, 7, 0, 7, 14, 15, 19, 15, 12, 10],
  bass = [0, -5, -9, -2];
export function music(stage: number, boss: boolean, volume: number) {
  if (!ctx || !bus) return;
  const t = ctx.currentTime;
  bus.gain.value = volume / 100;
  if (!volume) {
    next = t;
    beat = 0;
    return;
  }
  if (next < t) next = t + 0.02;
  const dt = boss ? 0.113 : 0.15;
  while (next < t + 0.1) {
    const root =
      55 * Math.pow(2, ((stage % 5) + bass[Math.floor(beat / 16) % 4]) / 12);
    if (beat % 4 === 0) {
      tone(root * 2, root * 2, next, dt * 3.8, 0.13, "triangle", bus);
      tone(135, 39, next, 0.16, 0.22, "sine", bus);
    }
    if (beat % 8 === 4) tone(3600, 800, next, 0.07, 0.018, "square", bus);
    if (beat % 2 === 0 || boss) {
      const f =
        root *
        4 *
        Math.pow(
          2,
          tune[(Math.floor(beat / (boss ? 1 : 2)) + stage * 2) % 16] / 12,
        );
      tone(f, f, next, dt * 2, 0.062, "sine", bus);
      tone(2 * f, 2 * f, next + 0.09, dt, 0.016, "triangle", bus);
    }
    beat++;
    next += dt;
  }
}
