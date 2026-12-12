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
let audio: AudioContext | undefined,
  sound = true;
function beep(hz: number, len = 0.08) {
  if (!sound || !audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.type = "triangle";
  o.frequency.value = hz;
  o.frequency.exponentialRampToValueAtTime(hz * 0.35, t + len);
  g.gain.value = 0.07;
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(t + len);
}
el("#sound").onclick = () => {
  sound = !sound;
  el("#sound").innerText = sound ? "Sound on" : "Muted";
};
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
  hp = 60,
  clock = 0,
  target = 0,
  practice = false;
let state: "menu" | "play" | "pause" | "end" = "menu";
const keys = new Set<string>();
const distance = 4000;
const phase = () => (hp > 40 ? 1 : hp > 20 ? 2 : 3);
function start(short: boolean) {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {}
  practice = short;
  frame = short ? distance : 0;
  hp = 60;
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
  el("#hangar").hidden = state === "pause";
}
function pause() {
  if (state === "play") {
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
  if (state === "play") pause();
};
let drag: number[] | undefined;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY, ship.y, ship.z];
};
canvas.onlostpointercapture = () => (drag = undefined);
canvas.onpointermove = (e) => {
  if (drag && state === "play") {
    const scale = 384 / canvas.clientWidth;
    ship.y = drag[2] + (e.clientX - drag[0]) * scale;
    ship.z = drag[3] - (e.clientY - drag[1]) * scale * 0.6;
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
  for (let i = 0; i < 18; i++)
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
  immune = 150;
  fuel = 100;
  if (--lives === 0) finish(false);
}
function aim(a: Body, d = 0) {
  const vx = -1.7;
  shots.push({
    ...a,
    vx,
    vy: ((ship.y - a.y) * -vx) / a.x + d,
    vz: ((ship.z - a.z) * -vx) / a.x,
  });
}
function step() {
  if (state !== "play") return;
  frame++;
  immune = Math.max(0, immune - 1);
  const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  ship.y += 2 * (held("ArrowRight", "KeyD") - held("ArrowLeft", "KeyA"));
  ship.z += 1.6 * (held("ArrowUp", "KeyW") - held("ArrowDown", "KeyS"));
  limit();
  if (frame % 8 === 0) {
    bolts.push({ ...ship, vx: 5, vy: 0, vz: 0 });
    beep(660, 0.05);
  }
  if (frame < distance) {
    fuel -= 0.033;
    if (fuel <= 0) hit();
    if (frame % 55 === 0 && frame < distance - 230) {
      const i = frame / 55,
        id = i % 7 === 0 ? 37 : i % 3 === 0 ? 36 : i % 2 ? 17 : 21;
      foes.push({
        id,
        x: 225,
        y: ((i * 47) % 119) - 59,
        z: id >= 36 ? 0 : (i * 23) % 68,
        life: 0,
        hp: id === 36 ? 2 : 1,
      });
    }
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
    const p = phase(),
      cycle = clock % 240;
    boss.y = 48 * Math.sin(clock * 0.022);
    boss.z = 35 + 24 * Math.sin(clock * 0.039);
    if (clock % 60 === 0) {
      aim(boss);
      if (p >= 2) {
        aim(boss, 0.4);
        aim(boss, -0.4);
      }
    }
    if (cycle === 120) target = ship.y;
    if (p === 3 && cycle === 60)
      for (let j = -3; j <= 3; j++)
        shots.push({ ...boss, vx: -1.65, vy: j * 0.32, vz: 0 });
    if (laser() && Math.abs(ship.y - target) < 10) hit();
    for (const b of bolts)
      if (near(b, boss, 25)) {
        b.x = 500;
        score += 50;
        if (--hp === 0) {
          score += 5000;
          burst(boss);
          finish(true);
          return;
        }
        if (hp % 20 === 0) {
          burst(boss);
          shots = [];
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
  return clock % 240 >= 180 && clock % 240 < 208;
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
    const x = (i * 193.37 + t * 0.009 * (1 + (i % 3))) % 384;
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
  c.globalAlpha = 0.61;
  for (let i = 0; i < 384; i++) {
    const u = scroll + i - 96;
    if (u >= 0 && u < map.width)
      c.drawImage(map, u, 0, 1, 232, i, 156 - Math.floor(i / 2), 1, 232);
  }
  c.restore();
  if (clock) {
    const x = X(boss),
      y = Y(boss);
    if (clock % 240 >= 120 && clock % 240 < 208) {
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
    shadow(boss);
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
      shadow(f);
      sprite(f.id, X(f), Y(f));
      label(
        f.id === 37 ? "FUEL" : String(Math.round(f.z)),
        X(f) - 6,
        Y(f) - 15,
        f.id === 37 ? mint : "white",
      );
    }
  shadow(ship);
  if (clock) {
    rect(10, 33, 138, 3, "#405178");
    rect(77 + boss.y, 30, 5, 9, pink);
    rect(77 + ship.y, 34, 5, 7, mint);
    label("LANE", 154, 38);
  }
  const x = X(ship),
    y = Y(ship);
  line(x, y, x, y + ship.z, mint);
  line(x, y, x + 230, y - 115, "#60ffcb55");
  if (immune % 8 < 5) pilot(x, y, 40);
  for (const b of bolts) line(X(b), Y(b), X(b) + 10, Y(b) - 5, mint, 2);
  for (const s of shots) {
    rect(X(s) - 4, Y(s) - 4, 8, 8, pink);
    rect(X(s) - 2, Y(s) - 2, 4, 4, "white");
  }
  for (const s of sparks) rect(X(s), Y(s), 3, 3, "#ffbe59");
  rect(0, 0, 384, 24, "#060b20ec");
  label("HULL " + lives, 9, 16, mint);
  label(String(score).padStart(6, "0"), 330, 16);
  label(clock ? "WARDEN 0" + phase() : "FUEL", 80, 16);
  rect(145, 10, 145, 5, "#343653");
  rect(
    145,
    10,
    145 * (clock ? hp / 60 : fuel / 100),
    5,
    clock || fuel < 25 ? pink : mint,
  );
  rect(0, 268, 384, 20, "#060b20ef");
  label("ALT " + Math.round(ship.z), 9, 282, mint);
  label(
    clock
      ? "CORE ALT " + Math.round(boss.z)
      : frame > 3760
        ? "WARDEN INBOUND"
        : "SECTOR " + (1 + Math.floor(frame / 1350)) + " / 3",
    148,
    282,
  );
  label(practice ? "TRAINING" : Math.floor(scroll / 40) + "%", 330, 282);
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
Promise.all([sheet.decode(), map.decode()]).then(() =>
  requestAnimationFrame(loop),
);
