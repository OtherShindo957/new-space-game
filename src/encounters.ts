export type Body = { x: number; y: number; z: number };
export type Enemy = Body & { id: number; hp: number; life: number };
export const stages = [
  {
    name: "Orbital Run",
    boss: "Warden",
    mini: "Scout",
    length: 4000,
    hp: 30,
    color: "#887bff",
  },
  {
    name: "Ion Rift",
    boss: "Manta",
    mini: "Siren",
    length: 2700,
    hp: 36,
    color: "#e85de5",
  },
  {
    name: "Asteroid Belt",
    boss: "Crusher",
    mini: "Drill",
    length: 3300,
    hp: 39,
    color: "#ff914e",
  },
  {
    name: "Frozen Orbit",
    boss: "Frost",
    mini: "Shard",
    length: 3000,
    hp: 42,
    color: "#56e6ff",
  },
];
export function maneuver(body: Body, id: number, mini: boolean, t: number) {
  const a = t * [0.014, 0.018, 0.012, 0.017][id];
  body.x = mini ? 165 : id === 2 ? 180 + 25 * Math.cos(2 * a) : 194;
  body.y =
    (mini ? 32 : 44) * (id === 2 ? Math.tanh(2 * Math.sin(a)) : Math.sin(a));
  body.z = 36 + (mini ? 14 : 21) * Math.sin(a * (id === 3 ? 2.7 : 1.7));
}
export function pattern(id: number, mini: boolean, n: number) {
  if (mini) return n % 2 ? [0] : [-0.22, 0.22];
  if (id === 1 && n % 2 === 0) return [-0.52, -0.2, 0.2, 0.52];
  if (id === 2) return n % 2 ? [0] : [-0.34, 0, 0.34];
  if (id === 3) return n % 2 ? [-0.15, 0.15] : [-0.48, -0.24, 0, 0.24, 0.48];
  return [0];
}
export function wave(
  stage: number,
  frame: number,
  foes: Enemy[],
  grounded: (u: number, y: number) => boolean,
) {
  const end = stages[stage].length,
    mid = end / 2;
  if (
    frame >= end - 300 ||
    (frame >= mid - 300 && frame <= mid + 60) ||
    foes.length >= 5
  )
    return;
  if (stage >= 2) {
    if (frame % 58) return;
    const n = frame / 58;
    if (n % 7 === 0) return;
    const id = n % 3 === 0 ? 21 : stage === 2 ? 70 : 71;
    foes.push({
      id,
      x: 225,
      y: ((n * 41) % 115) - 57,
      z: (n * 29) % 67,
      life: 0,
      hp: id === 70 ? 2 : 1,
    });
    return;
  }
  const second = stage === 1;
  const period = second ? 60 : 55;
  if (frame % period || foes.length >= 5) return;
  const i = frame / period;
  if (second) {
    if (i % 6 >= 4) return;
    const y = 38 * Math.sin(i * 1.8);
    for (const sign of [-1, 1])
      foes.push({
        id: sign === 1 && i % 3 === 0 ? 21 : 17,
        x: 225,
        y: y + sign * 20,
        z: 30 + sign * 14,
        life: 0,
        hp: 1,
      });
    return;
  }
  const y = ((i * 47) % 119) - 59,
    u = frame + 225 + y;
  if ((u > 1490 && u < 1770) || (u > 2400 && u < 2660) || i % 10 === 0) return;
  const id = i % 7 === 0 ? 37 : i % 3 === 0 ? 36 : i % 2 ? 17 : 21;
  if (id >= 36 && !grounded(u, y)) return;
  foes.push({
    id,
    x: 225,
    y,
    z: id >= 36 ? 0 : (i * 23) % 68,
    life: 0,
    hp: id === 36 ? 2 : 1,
  });
}
