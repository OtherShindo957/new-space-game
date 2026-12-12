import { render, X, Y } from "./render";
import { Effects } from "./effects";
import { award, credit, owns, hangar } from "./progression";
import {
  maneuver,
  pattern,
  stages,
  wave,
  type Body,
  type Enemy,
} from "./encounters";
import { sprites, terrain } from "./art";
const canvas = document.querySelector("canvas")!,
  c = canvas.getContext("2d")!;
c.imageSmoothingEnabled = false;
const el = (s: string) => document.querySelector<HTMLElement>(s)!;
const sheet = new Image(),
  map = new Image();
sheet.src = sprites;
map.src = terrain;
const names = ["Solar", "Glacier", "Orchid", "Ember", "Venom", "Crimson"],
  colors = ["#fff346", "#63faff", "#db89ff", "#ff992e", "#96ff48", "#ff3654"];
let skin = 0,
  best = 0;
try {
  skin = Number(localStorage.nsgSkin) || 0;
  best = Number(localStorage.nsgBest) || 0;
} catch {}
function choose(d: number) {
  skin = (skin + d + 6) % 6;
  el("#skin").innerText = "0" + (skin + 1) + " / " + names[skin];
  el("#skin").style.color = colors[skin];
  el("#best").innerText = "BEST " + String(best).padStart(6, "0");
  try {
    localStorage.nsgSkin = skin;
    localStorage.nsgBest = best;
  } catch {}
}
choose(0);
el("#prev").onclick = () => choose(-1);
el("#next").onclick = () => choose(1);

const fx = new Effects(c);
const defaults = {
  "Dynamic lighting": true,
  "Engine trails": true,
  Parallax: true,
  Widescreen: innerWidth > 720,

  "Auto-fire": true,
  Sound: true,
  Volume: 65,
  "Movement speed": 100,
  "Touch sensitivity": 100,
  "Invert altitude": false,
  "Aim line": true,
  "Altitude labels": true,
  Shadows: true,
  Particles: true,
  "Moving stars": true,
  "Hit flashing": true,
  "Pause on blur": true,
};
let options = { ...defaults };
try {
  Object.assign(options, JSON.parse(localStorage.nsgOptions || "{}"));
} catch {}
const dialog = document.querySelector("dialog")!,
  level = document.querySelector("select")!;
let firing = false,
  resumeAfter = false;
const preset = document.querySelector<HTMLSelectElement>("#preset")!;
preset.onchange = () => {
  const enabled = preset.selectedIndex === 0;
  Object.assign(options, {
    "Dynamic lighting": enabled,
    "Engine trails": enabled,
    Parallax: enabled,
    Particles: enabled,
    Shadows: true,
  });
  controls();
};
function sync() {
  preset.selectedIndex =
    options.Parallax || options["Dynamic lighting"] || options["Engine trails"]
      ? 0
      : 1;
  const width = options.Widescreen ? 512 : 384;
  if (canvas.width !== width) canvas.width = width;
  c.imageSmoothingEnabled = false;
  document.querySelector("main")!.classList.toggle("wide", options.Widescreen);

  el("#fire").hidden = options["Auto-fire"];
  el("#hint").innerText =
    "← → Strafe · ↑ ↓ Altitude · " +
    (options["Auto-fire"] ? "Auto-fire" : "Space / J");
  try {
    localStorage.nsgOptions = JSON.stringify(options);
  } catch {}
}
function controls() {
  el("#options").replaceChildren();
  for (const key of Object.keys(defaults) as (keyof typeof defaults)[]) {
    const label = document.createElement("label"),
      input = document.createElement("input"),
      caption = document.createElement("span");
    const numeric = typeof defaults[key] === "number";
    input.type = numeric ? "range" : "checkbox";
    input.min = key === "Volume" ? "0" : "50";
    input.max = key === "Volume" ? "100" : "150";
    input.checked = !!options[key];
    input.value = String(options[key]);
    const refresh = () =>
      (caption.textContent = key + (numeric ? " " + input.value + "%" : ""));
    input.oninput = () => {
      Object.assign(options, { [key]: numeric ? +input.value : input.checked });
      refresh();
      sync();
    };
    refresh();
    label.append(caption, input);
    el("#options").append(label);
  }
  sync();
}
controls();
el("#settings").onclick = () => {
  resumeAfter = state === "play";
  if (resumeAfter) pause();
  dialog.showModal();
};
el("#done").onclick = () => dialog.close();
dialog.onclose = () => {
  if (resumeAfter && document.hasFocus()) pause();
  resumeAfter = false;
};
el("#reset").onclick = () => {
  options = { ...defaults };
  controls();
};
el("#fire").onpointerdown = (e) => {
  el("#fire").setPointerCapture(e.pointerId);
  firing = true;
};
el("#fire").onlostpointercapture = () => (firing = false);
let audio: AudioContext | undefined;
function beep(hz: number, len = 0.08) {
  if (!options.Sound || !audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.type = "triangle";
  o.frequency.value = hz;
  o.frequency.exponentialRampToValueAtTime(hz * 0.35, t + len);
  g.gain.value = 0.001 * options.Volume;
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(t + len);
}

type Shot = Body & { vx: number; vy: number; vz: number };

const ship = { x: 0, y: 0, z: 30 },
  boss = { x: 194, y: 0, z: 36 };
let foes: Enemy[] = [],
  shots: Shot[] = [],
  bolts: Shot[] = [],
  sparks: Shot[] = [];
let frame = 0,
  score = 0,
  lives = 3,
  fuel = 100,
  immune = 0,
  hp = 30,
  clock = 0,
  target = 0,
  practice = false;
let state: "menu" | "play" | "pause" | "end" = "menu";
const keys = new Set<string>();

let stage = 0,
  mini = false,
  midDone = false,
  death = 0,
  win = 0,
  rapid = 0,
  barrier = false,
  slow = 0,
  notice = "",
  noticeTime = 0;
let pickups: (Body & { kind: number })[] = [];
const capacity = () => (owns(2) ? 125 : 100);
const reward = (id: number) => {
  if (!practice) award(id);
};
el("#lab").onclick = () => {
  if (state === "play") pause();
  hangar();
};
let volley = 0,
  distance = 4000,
  maxHp = 30,
  motion = 0,
  shield = 100,
  nextAttack = 0,
  cooldown = 0;
const phase = () => (hp > (maxHp * 2) / 3 ? 1 : hp > maxHp / 3 ? 2 : 3);
const bossName = () =>
  (mini ? stages[stage].mini : stages[stage].boss).toUpperCase();
const speed = () => [0, 1, 0.7, 0.43][phase()];
const damage = () => [0, 50, 30, 15][phase()];
function start(short: boolean) {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {}
  stage = level.selectedIndex;
  distance = stages[stage].length;
  maxHp = stages[stage].hp;
  mini = false;
  midDone = short;
  death = win = rapid = slow = noticeTime = 0;
  barrier = false;
  pickups = [];
  fx.reset();
  shield = capacity();
  motion = cooldown = 0;
  volley = 0;
  nextAttack = 90;
  firing = false;
  practice = short;
  frame = short ? distance : 0;
  hp = maxHp;
  lives = owns(3) ? 4 : 3;
  fuel = 100;
  score = clock = immune = 0;
  ship.y = 0;
  ship.z = 36;
  foes = [];
  shots = [];
  bolts = [];
  sparks = [];
  state = "play";
  el("article").hidden = true;
  beep(900, 0.35);
}
function panel(title: string, detail: string) {
  el("article").hidden = false;
  el("h1").innerText = title;
  el("#tag").innerText = detail;
  el("#launch").innerText = state === "pause" ? "Resume ▶" : "Launch ▶";
  el("#practice").innerText =
    state === "pause" ? "Quit flight" : "Boss practice";
  level.hidden = el("#hangar").hidden = state === "pause";
}
function pause() {
  if (state === "play") {
    keys.clear();
    drag = undefined;
    firing = false;
    state = "pause";
    panel("PAUSED", "FLIGHT ON HOLD");
  } else if (state === "pause") {
    state = "play";
    el("article").hidden = true;
  }
}
function finish(won: boolean) {
  state = "end";
  if (!practice) best = Math.max(score, best);
  choose(0);
  panel(
    won ? "SECTOR CLEAR" : "SHIP LOST",
    (practice ? "PRACTICE" : "SCORE") + " / " + score,
  );
  beep(won ? 1400 : 120, 0.7);
}
el("#pause").onclick = pause;
el("#launch").onclick = () => (state === "pause" ? pause() : start(false));
el("#practice").onclick = () => {
  if (state === "pause") {
    state = "menu";
    panel("NEW SPACE\nGAME", "01 / ORBITAL ARCADE");
  } else start(true);
};
onkeydown = (e) => {
  if (document.querySelector("dialog[open]") || e.target === level) return;
  if (state === "play" && e.code === "Space") e.preventDefault();
  if (e.key.startsWith("Arrow")) e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (["Escape", "KeyP"].includes(e.code)) pause();
  if (state === "menu" || state === "end") {
    if (e.code === "ArrowLeft") choose(-1);
    if (e.code === "ArrowRight") choose(1);
    if (e.code === "Enter" && e.target === document.body) start(false);
  }
};
onkeyup = (e) => keys.delete(e.code);
onblur = () => {
  keys.clear();
  firing = false;
  drag = undefined;
  if (options["Pause on blur"] && state === "play") pause();
};
let drag: number[] | undefined;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY, ship.y, ship.z];
};
canvas.onlostpointercapture = () => (drag = undefined);
canvas.onpointermove = (e) => {
  if (drag && !death && !win && state === "play") {
    const scale =
      ((canvas.width / canvas.clientWidth) * options["Touch sensitivity"]) /
      100;
    ship.y = drag[2] + (e.clientX - drag[0]) * scale;
    ship.z =
      drag[3] -
      (e.clientY - drag[1]) *
        scale *
        0.6 *
        (options["Invert altitude"] ? -1 : 1);
    limit();
  }
};
function limit() {
  ship.y = Math.max(-68, Math.min(68, ship.y));
  ship.z = Math.max(0, Math.min(72, ship.z));
}
function near(a: Body, b: Body, r: number) {
  return (
    Math.abs(a.x - b.x) < r &&
    Math.abs(a.y - b.y) < r &&
    Math.abs(a.z - b.z) < r
  );
}
function burst(a: Body) {
  fx.explode(X(a), Y(a), a === boss ? 42 : a === ship ? 32 : 19);
  for (let i = 0; options.Particles && i < 18; i++)
    sparks.push({
      ...a,
      vx: Math.random() * 5 - 2.5,
      vy: Math.random() * 4 - 2,
      vz: 3,
    });
  beep(170, 0.24);
}
function hit() {
  if (immune || death || win || state !== "play") return;
  if (barrier) {
    barrier = false;
    immune = 80;
    beep(400);
    return;
  }
  if (clock) {
    shield = Math.max(0, shield - damage());
    if (shield > 0) {
      immune = 65;
      fx.explode(X(ship), Y(ship), 12);
      return;
    }
  }
  burst(ship);
  lives--;
  death = 100;
  drag = undefined;
  rapid = slow = 0;
  shots = [];
  bolts = [];
  fx.trails = [];
}
function aim(a: Body, d = 0) {
  const vx = clock ? -1.45 * speed() : -1.7;
  shots.push({
    ...a,
    vx,
    vy: ((ship.y - a.y) * -vx) / a.x + d,
    vz: ((ship.z - a.z) * -vx) / a.x,
  });
}

// Sample the same projected terrain used for drawing. Ground objects follow
// the scroll exactly, so their map coordinate stays fixed after placement.
let pixels: Uint8ClampedArray;
const mask = document
  .createElement("canvas")
  .getContext("2d", { willReadFrequently: true })!;
function grounded(u: number, lane: number) {
  if (stage !== 0 || u < 12 || u >= map.width - 12) return false;

  let n = 0;
  for (let row = 103 + lane; row < 117 + lane; row++)
    for (let col = u - 10; col < u + 10; col++)
      if (pixels[4 * (row * map.width + col) + 3]) n++;
  return n > 220;
}

function encounter(small: boolean) {
  mini = small;
  maxHp = hp = small ? 8 + stage : stages[stage].hp;
  clock = motion = volley = 0;
  nextAttack = 90;
  shield = capacity();
  foes = [];
  shots = [];
  bolts = [];
  pickups = [];
  sparks = [];
  target = 0;
}
function collect() {
  if (
    frame % 440 === 160 &&
    distance - frame > 300 &&
    Math.abs(frame - distance / 2) > 240
  )
    pickups.push({
      x: 210,
      y: ship.y,
      z: ship.z,
      kind: Math.floor(frame / 440) % 3,
    });
  for (const p of pickups) {
    p.x -= 1.3;
    if (near(p, ship, owns(5) ? 40 : 20)) {
      if (!p.kind) rapid = 540;
      else if (p.kind === 1) barrier = true;
      else fuel = 100;
      notice = ["RAPID FIRE", "BARRIER", "REFUEL"][p.kind];
      noticeTime = 90;
      p.x = -50;
      score += 200;
      reward(1);
      beep(1300, 0.25);
    }
  }
  pickups = pickups.filter((p) => p.x > -24);
}
function step() {
  if (state !== "play") return;
  fx.tick();
  if (win) {
    if (win % 10 === 0)
      fx.explode(
        X(boss) + Math.sin(win) * 30,
        Y(boss) + Math.cos(win) * 24,
        32,
      );
    if (!--win) finish(true);
    return;
  }
  if (death) {
    death--;
    if (death === 65) {
      if (!lives) {
        finish(false);
        return;
      }
      ship.y = 0;
      ship.z = 36;
      shield = capacity();
      fuel = 100;
      beep(1100, 0.6);
    }
    if (!death) immune = 150;
    return;
  }
  if (!mini && !clock && frame < distance) frame++;
  if (!midDone && frame === distance / 2) {
    midDone = true;
    encounter(true);
  }
  if (!clock && frame === distance) encounter(false);
  if (rapid) rapid--;
  if (slow) slow--;
  if (noticeTime) noticeTime--;
  immune = Math.max(0, immune - 1);
  if (!practice && score >= 10000) award(9);
  const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  ship.y +=
    (slow ? 0.55 : 1) *
    (options["Movement speed"] / 50) *
    (held("ArrowRight", "KeyD") - held("ArrowLeft", "KeyA"));
  ship.z +=
    options["Movement speed"] *
    (slow ? 0.009 : 0.016) *
    (options["Invert altitude"] ? -1 : 1) *
    (held("ArrowUp", "KeyW") - held("ArrowDown", "KeyS"));
  limit();
  if (options["Engine trails"])
    fx.trails.push({ x: X(ship) - 11, y: Y(ship) + 5 });
  if (
    --cooldown <= 0 &&
    (options["Auto-fire"] || keys.has("Space") || keys.has("KeyJ") || firing)
  ) {
    cooldown = rapid ? 4 : owns(0) ? 7 : 8;
    if (owns(1))
      for (const d of [-1, 1])
        bolts.push({ ...ship, vx: 5, vy: d * 0.76, vz: 0 });

    bolts.push({ ...ship, vx: 5, vy: 0, vz: 0 });
    beep(660, 0.05);
  }
  if (!mini && frame < distance) {
    fuel -= (owns(4) ? 0.75 : 1) * (stage >= 2 ? 0.026 : 0.033);
    collect();
    if (fuel <= 0) hit();
    if (state !== "play") return;
    wave(stage, frame, foes, grounded);
    for (const f of foes) {
      f.life++;
      f.x -= f.id === 36 || f.id === 37 ? 1 : 1.45;
      if (f.id === 21) f.y += Math.sin(f.life * 0.055) * 0.65;
      if (f.life === 79 && (f.id === 36 || f.id === 21)) aim(f);
      if (f.id === 71 && near(ship, f, 26)) slow = 80;
      if (near(ship, f, 13)) {
        if (f.id === 37) fuel = 100;
        else if (f.id === 71) slow = 140;
        else hit();
        f.hp = 0;
      }
      for (const b of bolts)
        if (f.hp && near(b, f, 15)) {
          b.x = 500;
          if (--f.hp === 0) {
            score += 150;
            if (f.id !== 37) {
              reward(0);
              if (!practice) credit(1);
            }
            burst(f);
            if (f.id === 37) fuel = 100;
          }
        }
    }
    foes = foes.filter((f) => f.hp && f.x > -28);
  } else {
    clock++;

    motion += speed();

    maneuver(boss, stage, mini, motion);
    if (clock >= nextAttack) {
      nextAttack =
        clock + Math.round((mini ? 120 : stage === 0 ? 108 : 90) / speed());
      for (const d of pattern(stage, mini, volley++)) aim(boss, d * speed());
    }
    if (!mini && stage === 0 && clock % 330 === 150) target = ship.y;
    if (laser() && Math.abs(ship.y - target) < 10) hit();
    if (state !== "play") return;
    for (const b of bolts)
      if (near(b, boss, mini ? 19 : 25)) {
        b.x = 500;
        score += 50;
        const before = phase();
        if (--hp === 0) {
          burst(boss);
          shots = [];
          bolts = [];
          if (mini) {
            reward(2);
            credit(4);
            score += 1000;
            mini = false;
            clock = 0;
            fuel = 100;
            immune = 100;
            notice = "PATROL CLEAR";
            noticeTime = 105;
          } else {
            score += 5000;
            win = 65;
            if (!practice) {
              credit(10);
              award(3 + stage);
              if (lives === (owns(3) ? 4 : 3)) award(7);
              if (score >= 10000) award(9);
            }
          }

          return;
        }
        if (phase() !== before) {
          fx.explode(X(boss) + (before === 1 ? -35 : 35), Y(boss), 27);
          beep(145, 0.3);
          shots = [];
          nextAttack = clock + Math.round(100 / speed());
        }
      }
  }
  for (const v of [...shots, ...bolts, ...sparks]) {
    v.x += v.vx;
    v.y += v.vy;
    v.z += v.vz;
  }
  for (const s of shots)
    if (near(s, ship, 9)) {
      if (stage === 3 && !immune) slow = 75;
      hit();
      s.x = -60;
    }
  shots = shots.filter((s) => s.x > -35);
  bolts = bolts.filter((b) => b.x < 250);
  sparks = sparks.filter((s) => (s.vz -= 0.19) > -3);
}
function laser() {
  return !mini && stage === 0 && clock % 330 >= 240 && clock % 330 < 260;
}
export function snapshot() {
  return {
    state,
    level,
    stage,
    canvas,
    options,
    c,
    fx,
    colors,
    skin,
    frame,
    map,
    clock,
    boss,
    mini,
    target,
    laser,
    phase,
    motion,
    grounded,
    foes,
    ship,
    pickups,
    death,
    win,
    barrier,
    immune,
    bolts,
    shots,
    sparks,
    lives,
    score,
    shield,
    hp,
    maxHp,
    fuel,
    bossName,
    distance,
    practice,
    noticeTime,
    notice,
    rapid,
    slow,
    sheet,
  };
}
function draw(t: number) {
  render(t, snapshot());
}
let last = 0,
  acc = 0;
function loop(t: number) {
  acc += Math.min(100, t - last);
  last = t;
  while (acc >= 1000 / 60) {
    step();
    acc -= 1000 / 60;
  }
  draw(t);
  requestAnimationFrame(loop);
}
Promise.all([sheet.decode(), map.decode()]).then(() => {
  mask.canvas.width = map.width;
  mask.canvas.height = map.height;
  mask.drawImage(map, 0, 0);
  pixels = mask.getImageData(0, 0, map.width, map.height).data;
  requestAnimationFrame(loop);
});
