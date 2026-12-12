export type Body = { x: number; y: number; z: number };
export type Enemy = Body & { id: number; hp: number; life: number };
export const stages = [
  {
    name: "Orbital Run",
    boss: "Warden",
    mini: "Scout",
    length: 4000,
    hp: 160,
    color: "#887bff",
  },
  {
    name: "Ion Rift",
    boss: "Manta",
    mini: "Siren",
    length: 2700,
    hp: 210,
    color: "#e85de5",
  },
  {
    name: "Asteroid Belt",
    boss: "Crusher",
    mini: "Drill",
    length: 3300,
    hp: 260,
    color: "#ff914e",
  },
  {
    name: "Frozen Orbit",
    boss: "Frost",
    mini: "Shard",
    length: 3000,
    hp: 320,
    color: "#56e6ff",
  },
  {
    name: "Solar Storm",
    boss: "Helios",
    mini: "Flare",
    length: 3400,
    hp: 300,
    color: "#ff7640",
  },
  {
    name: "Abandoned Station",
    boss: "Phantom",
    mini: "Relay",
    length: 3600,
    hp: 320,
    color: "#4bfebb",
  },
  {
    name: "Black Hole",
    boss: "Singularity",
    mini: "Orbit",
    length: 3700,
    hp: 345,
    color: "#bb7fff",
  },
  {
    name: "Final Frontier",
    boss: "Overlord",
    mini: "Aegis",
    length: 4000,
    hp: 380,
    color: "#ff5278",
  },
];
export function maneuver(body: Body, id: number, mini: boolean, t: number) {
  const a = t * [0.014, 0.018, 0.012, 0.017, 0.021, 0.014, 0.018, 0.019][id];
  body.x = mini ? 165 : id === 2 || id === 7 ? 178 + 24 * Math.cos(2 * a) : 188;
  body.y =
    (mini ? 32 : 44) *
    ([2, 5].includes(id) ? Math.tanh(2 * Math.sin(a)) : Math.sin(a));
  body.z =
    36 +
    (mini ? 14 : 21) *
      Math.sin(
        a * [1.7, 1.7, 1.7, 2.7, 2, 3, 1, 2.3][id] + (id === 6 ? 1.57 : 0),
      );
}
export function pattern(id: number, mini: boolean, n: number, phase: number) {
  if (mini) return n % 2 ? [0] : [-0.18, 0.18];
  const k = (n + phase - 1) % 3;
  const fan = [-0.36, 0, 0.36],
    split = [-0.48, -0.16, 0.16, 0.48];
  switch (id) {
    case 0:
      return k === 1 ? fan : [0];
    case 1:
      return k === 0 ? split : [0];
    case 2:
      return k === 2 ? [-0.2, 0.2] : fan;
    case 3:
      return k === 0 ? split : [-0.48, -0.24, 0, 0.24, 0.48];
    case 4:
      return k === 2 ? fan : [-0.32, 0, 0.32];
    case 5:
      return k === 1 ? [0] : [-0.18, 0.18];
    case 6:
      return [-0.48, -0.24, 0, 0.24, 0.48].map((x) => x + (k - 1) * 0.11);
    default:
      return k === 0 ? split : k === 1 ? fan : [-0.42, -0.21, 0, 0.21, 0.42];
  }
}
export const random = (min: number, max: number) =>
  Math.floor(min + Math.random() * (1 + max - min));
export function wave(
  stage: number,
  frame: number,
  foes: Enemy[],
  grounded: (u: number, y: number) => boolean,
  d: number,
) {
  const end = stages[stage].length,
    mid = end / 2;
  if (
    frame < 95 ||
    frame >= end - 300 ||
    (frame >= mid - 300 && frame <= mid + 60) ||
    foes.length >= 5
  )
    return;
  const period = [82, 63, 52, 43][d];
  if (frame % period) return;
  const lane = random(-41, 41),
    alt = random(15, 55),
    layout = random(0, 3);
  const count =
    frame < 480
      ? 1
      : Math.min(
          6 - foes.length,
          1 +
            Number(layout > 1 || stage === 1) +
            Number(d >= 2 && layout === 3),
        );
  for (let j = 0; j < count; j++) {
    const y = Math.round(lane + (j - (count - 1) / 2) * 22),
      x = 225 - j * 19;
    const u = frame + x + y,
      ground = stage === 0 && grounded(u, y);
    let id = frame < 420 ? 17 : Math.random() < 0.39 ? 21 : 17;
    if (ground && random(0, 3) === 0) id = random(0, 1) ? 36 : 37;
    if (stage >= 2 && Math.random() < (stage <= 3 ? 0.56 : 0.32))
      id = [0, 0, 70, 71, 72, 21, 70, random(70, 72)][stage];
    if (j && id === 21) id = 17;
    foes.push({
      id,
      x,
      y,
      z:
        id === 36 || id === 37 ? 0 : alt + (layout % 2 ? 1 : -1) * (j % 2) * 12,
      life: 0,
      hp: id === 70 || id === 36 ? 2 : 1,
    });
  }
}
