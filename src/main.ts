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

const defaults = {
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
function sync() {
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
type Body = { x: number; y: number; z: number };
type Shot = Body & { vx: number; vy: number; vz: number };
type Enemy = Body & { id: number; hp: number; life: number };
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

let volley = 0,
  second = false,
  distance = 4000,
  maxHp = 30,
  motion = 0,
  shield = 100,
  nextAttack = 0,
  cooldown = 0;
const phase = () => (hp > (maxHp * 2) / 3 ? 1 : hp > maxHp / 3 ? 2 : 3);
const bossName = () => (second ? "MANTA" : "WARDEN");
const speed = () => [0, 1, 0.7, 0.43][phase()];
const damage = () => [0, 50, 30, 15][phase()];
function start(short: boolean) {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {}
  second = level.selectedIndex === 1;
  distance = second ? 2700 : 4000;
  maxHp = second ? 36 : 30;
  shield = 100;
  motion = cooldown = 0;
  volley = 0;
  nextAttack = 90;
  firing = false;
  practice = short;
  frame = short ? distance : 0;
  hp = maxHp;
  lives = 3;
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
  if (dialog.open || e.target === level) return;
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
  if (drag && state === "play") {
    const scale =
      ((384 / canvas.clientWidth) * options["Touch sensitivity"]) / 100;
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
  if (immune || state !== "play") return;
  burst(ship);
  if (clock) {
    shield = Math.max(0, shield - damage());
    if (shield > 0) {
      immune = 65;
      return;
    }
  }
  shield = 100;
  immune = 150;
  fuel = 100;
  if (--lives === 0) finish(false);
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
const mask = document
  .createElement("canvas")
  .getContext("2d", { willReadFrequently: true })!;
function grounded(u: number, lane: number) {
  if (second || u < 12 || u >= map.width - 12) return false;
  const pixels = mask.getImageData(u - 10, 110 + lane - 7, 20, 14).data;
  let n = 0;
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) n++;
  return n > 220;
}
function spawn() {
  const period = second ? 60 : 55;
  if (frame % period || frame >= distance - 300 || foes.length >= 5) return;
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
function step() {
  if (state !== "play") return;
  frame++;
  immune = Math.max(0, immune - 1);
  const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  ship.y +=
    (options["Movement speed"] / 50) *
    (held("ArrowRight", "KeyD") - held("ArrowLeft", "KeyA"));
  ship.z +=
    options["Movement speed"] *
    0.016 *
    (options["Invert altitude"] ? -1 : 1) *
    (held("ArrowUp", "KeyW") - held("ArrowDown", "KeyS"));
  limit();
  if (frame === distance) {
    foes = [];
    shots = [];
    bolts = [];
    sparks = [];
    immune = 0;
  }
  if (
    --cooldown <= 0 &&
    (options["Auto-fire"] || keys.has("Space") || keys.has("KeyJ") || firing)
  ) {
    cooldown = 8;
    bolts.push({ ...ship, vx: 5, vy: 0, vz: 0 });
    beep(660, 0.05);
  }
  if (frame < distance) {
    fuel -= 0.033;
    if (fuel <= 0) hit();
    if (state !== "play") return;
    spawn();
    for (const f of foes) {
      f.life++;
      f.x -= f.id >= 36 ? 1 : 1.45;
      if (f.id === 21) f.y += Math.sin(f.life * 0.055) * 0.65;
      if (f.life === 79 && (f.id === 36 || f.id === 21)) aim(f);
      if (near(ship, f, 13)) {
        if (f.id === 37) fuel = 100;
        else hit();
        f.hp = 0;
      }
      for (const b of bolts)
        if (f.hp && near(b, f, 15)) {
          b.x = 500;
          if (--f.hp === 0) {
            score += 150;
            burst(f);
            if (f.id === 37) fuel = 100;
          }
        }
    }
    foes = foes.filter((f) => f.hp && f.x > -28);
  } else {
    clock++;

    motion += speed();
    boss.y = (second ? 50 : 40) * Math.sin(motion * (second ? 0.018 : 0.014));
    boss.z =
      36 + (second ? 22 : 18) * Math.sin(motion * (second ? 0.036 : 0.023));
    if (clock >= nextAttack) {
      nextAttack = clock + Math.round((second ? 90 : 108) / speed());
      if (second && volley++ % 2 === 0) {
        // A fan with a safe gap on the centerline.
        for (const d of [-0.52, -0.2, 0.2, 0.52]) aim(boss, d * speed());
      } else aim(boss);
    }
    if (!second && clock % 330 === 150) target = ship.y;
    if (laser() && Math.abs(ship.y - target) < 10) hit();
    if (state !== "play") return;
    for (const b of bolts)
      if (near(b, boss, 25)) {
        b.x = 500;
        score += 50;
        const before = phase();
        if (--hp === 0) {
          score += 5000;
          burst(boss);
          finish(true);
          return;
        }
        if (phase() !== before) {
          burst(boss);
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
      hit();
      s.x = -60;
    }
  shots = shots.filter((s) => s.x > -35);
  bolts = bolts.filter((b) => b.x < 250);
  sparks = sparks.filter((s) => (s.vz -= 0.19) > -3);
}
function laser() {
  return !second && clock % 330 >= 240 && clock % 330 < 260;
}
const mint = "#66ffdf",
  pink = "#ff547e";
function rect(x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function label(s: string, x: number, y: number, color = "white") {
  c.font = "bold 10px monospace";
  c.fillStyle = color;
  c.fillText(s, x, y);
}
function sprite(i: number, x: number, y: number, size = 32) {
  c.drawImage(
    sheet,
    (i % 8) * 32,
    Math.floor(i / 8) * 32,
    32,
    32,
    Math.round(x - size / 2),
    Math.round(y - size / 2),
    size,
    size,
  );
}
function pilot(x: number, y: number, size: number) {
  c.save();
  c.filter = "hue-rotate(" + [0, 145, 240, 330, 65, 0][skin] + "deg)";
  sprite(skin === 5 ? 63 : 0, x, y, size);
  c.restore();
}
const X = (a: Body) => 96 + a.x + a.y,
  Y = (a: Body) => 218 - a.x / 2 + a.y / 2 - a.z;
function shadow(a: Body) {
  c.fillStyle = "#050319ab";
  c.beginPath();
  c.ellipse(X(a), Y(a) + a.z + 5, 12, 4, 0, 0, 7);
  c.fill();
}
function line(
  x: number,
  y: number,
  u: number,
  v: number,
  color: string,
  width = 1,
) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function draw(t: number) {
  rect(0, 0, 384, 288, "#070c21");
  const sky = c.createRadialGradient(275, 114, 5, 275, 114, 225);
  sky.addColorStop(0, "#4a387e");
  sky.addColorStop(0.6, "#16244c");
  sky.addColorStop(1, "#070c21");
  c.fillStyle = sky;
  c.fillRect(0, 0, 384, 288);
  for (let i = 1; i <= 150; i++) {
    const x =
      (i * 193.37 + (options["Moving stars"] ? t : 0) * 0.009 * (1 + (i % 3))) %
      384;
    rect(
      384 - x,
      (i * i * 23.17 + x * 0.5) % 288,
      i % 8 ? 1 : 2,
      1,
      i % 5 ? "#7584ba" : "white",
    );
  }
  if (state === "menu" || state === "end") {
    for (let i = 0; i < 102; i++) {
      const y = i - 51,
        r = Math.sqrt(2601 - y * y);
      if (i % 7 !== 0 || i < 45)
        rect(
          285 - r,
          129 + y,
          2 * r,
          1,
          "hsl(" + (33 - i * 0.54) + " 96% 64%)",
        );
    }
    for (let i = 0; i < 3; i++)
      line(
        215,
        205 + i * 9,
        300,
        163 + i * 9,
        ["#ff557a", "#fff079", mint][i],
        4,
      );
    pilot(299, 142 + Math.sin(t / 430) * 4, 176);
    return;
  }
  const scroll = Math.min(distance, frame);
  c.save();
  if (second) {
    for (let i = 0; i < 11; i++) {
      const x = ((((i * 64 - scroll * 0.55) % 640) + 640) % 640) - 110;
      const y = 235 - x * 0.5;
      c.strokeStyle = i % 3 ? "#7342aa88" : "#e751ac88";
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(x, y, 65, 125, -0.35, 0, 7);
      c.stroke();
    }
  } else {
    c.globalAlpha = 0.61;
    for (let i = 0; i < 384; i++) {
      const u = scroll + i - 96;
      if (u >= 0 && u < map.width)
        c.drawImage(map, u, 0, 1, 232, i, 156 - Math.floor(i / 2), 1, 232);
    }
  }
  c.restore();
  if (clock) {
    const x = X(boss),
      y = Y(boss);
    if (!second && clock % 330 >= 150 && clock % 330 < 260) {
      const a = 96 + target,
        b = 218 + target / 2;
      for (let z = 0; z <= 72; z += 6)
        line(
          a - 20,
          b + 10 - z,
          a + 210,
          b - 105 - z,
          laser() ? "#ff3766aa" : "#ff53703a",
          laser() ? 7 : 2,
        );
      label(laser() ? "BEAM" : "MOVE SIDEWAYS", a - 18, b - 80, pink);
    }
    if (options.Shadows) shadow(boss);
    if (second) {
      for (const d of [-1, 1]) {
        c.fillStyle = "#f76cb5";
        c.beginPath();
        c.moveTo(x, y - 18);
        c.lineTo(x + d * 52, y - 32);
        c.lineTo(x + d * 26, y + 16);
        c.lineTo(x, y + 9);
        c.fill();
        line(x + d * 12, y, x + d * 41, y - 23, mint, 4);
      }
      sprite(51, x, y, 62);
    } else
      for (let i = 0; i < 4; i++)
        sprite(
          52 + i,
          x - 24 + (i % 2) * 48,
          y - 24 + Math.floor(i / 2) * 48,
          48,
        );
    rect(x - 8, y - 8, 16, 16, pink);
    rect(x - 4, y - 4, 8, 8, "white");
    label("CORE " + phase(), x - 18, y + 43);
  } else
    for (const f of foes) {
      if (
        options.Shadows &&
        grounded(Math.floor(scroll + f.x + f.y), Math.round(f.y))
      )
        shadow(f);
      sprite(f.id, X(f), Y(f));
      if (options["Altitude labels"] || f.id === 37)
        label(
          f.id === 37 ? "FUEL" : String(Math.round(f.z)),
          X(f) - 6,
          Y(f) - 15,
          f.id === 37 ? mint : "white",
        );
    }
  if (
    options.Shadows &&
    grounded(Math.floor(scroll + ship.y), Math.round(ship.y))
  )
    shadow(ship);
  if (clock) {
    rect(10, 33, 138, 3, "#405178");
    rect(77 + boss.y, 30, 5, 9, pink);
    rect(77 + ship.y, 34, 5, 7, mint);
    label("LANE", 154, 38);
  }
  const x = X(ship),
    y = Y(ship);
  if (options["Aim line"]) line(x, y, x, y + ship.z, mint);
  if (options["Aim line"]) line(x, y, x + 230, y - 115, "#60ffcb55");
  if (!options["Hit flashing"] || immune % 8 < 5) pilot(x, y, 40);
  for (const b of bolts) line(X(b), Y(b), X(b) + 10, Y(b) - 5, mint, 2);
  for (const s of shots) {
    rect(X(s) - 4, Y(s) - 4, 8, 8, pink);
    rect(X(s) - 2, Y(s) - 2, 4, 4, "white");
  }
  for (const s of sparks) rect(X(s), Y(s), 3, 3, "#ffbe59");
  rect(0, 0, 384, 24, "#060b20ec");
  label("HULL " + lives, 9, 16, mint);
  label(String(score).padStart(6, "0"), 330, 16);
  label(clock ? bossName() + " 0" + phase() : "FUEL", 80, 16);
  rect(145, 10, 145, 5, "#343653");
  rect(
    145,
    10,
    145 * (clock ? hp / maxHp : fuel / 100),
    5,
    clock || fuel < 25 ? pink : mint,
  );
  rect(0, 268, 384, 20, "#060b20ef");
  label("ALT " + Math.round(ship.z), 9, 282, mint);
  label(
    clock
      ? "CORE ALT " + Math.round(boss.z)
      : frame >= distance - 300
        ? bossName() + " INBOUND"
        : second
          ? "ION RIFT"
          : "SECTOR " + (1 + Math.floor(frame / 1350)) + " / 3",
    148,
    282,
  );
  if (clock) label("SHIELD " + shield, 60, 282, mint);
  label(
    practice ? "TRAINING" : Math.floor((100 * scroll) / distance) + "%",
    330,
    282,
  );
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
  requestAnimationFrame(loop);
});
