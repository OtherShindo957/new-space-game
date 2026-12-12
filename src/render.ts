import type { snapshot } from "./main";
import { stages, type Body, type Enemy } from "./encounters";
export const X = (a: Body) => 96 + a.x + a.y,
  Y = (a: Body) => 218 - a.x / 2 + a.y / 2 - a.z;
export function render(
  t: number,
  {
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
  }: ReturnType<typeof snapshot>,
) {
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
  function shadow(a: Body) {
    c.save();
    c.translate(X(a) + a.z * 0.08, Y(a) + a.z + 3);
    c.scale(1 - a.z * 0.003, 0.52);
    c.globalAlpha = 0.74 - a.z * 0.006;
    c.filter = "brightness(0)";
    sprite(a === ship ? 0 : (a as Enemy).id, 0, 0, a === ship ? 40 : 32);
    c.restore();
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

  function rock(x: number, y: number, r: number, ice: boolean, angle: number) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4,
        b = a + Math.PI / 4;
      c.fillStyle = (
        ice
          ? ["#2681bc", "#6beeff", "#b5feff", "#4679bd"]
          : ["#a65638", "#e19559", "#653949", "#ba775d"]
      )[j % 4];
      c.beginPath();
      c.moveTo(-r * 0.22, -r * 0.24);
      c.lineTo(
        r * Math.cos(a) * (j % 2 ? 0.76 : 1),
        r * Math.sin(a) * (j % 2 ? 0.76 : 1),
      );
      c.lineTo(
        r * Math.cos(b) * (j % 2 ? 1 : 0.76),
        r * Math.sin(b) * (j % 2 ? 1 : 0.76),
      );
      c.fill();
    }
    c.restore();
  }

  const menu = state === "menu" || state === "end",
    idx = menu ? level.selectedIndex : stage;
  const off = (canvas.width - 384) / 2,
    light = options["Dynamic lighting"];
  c.setTransform(1, 0, 0, 1, off, 0);
  fx.sky(
    options["Moving stars"] ? t : 0,
    canvas.width,
    stages[idx].color,
    options.Parallax,
    menu,
  );
  if (menu) {
    if (light) fx.glow(258, 169, 52, colors[skin]);
    for (let i = 0; i < 3; i++)
      line(
        215 + Math.sin(t / 120) * 8,
        205 + i * 9,
        300,
        163 + i * 9,
        ["#ff557a", "#fff079", mint][i],
        4,
      );
    pilot(299, 142 + Math.sin(t / 430) * 4, 176);
    return;
  }
  const scroll = frame;
  c.save();
  if (stage >= 2) {
    for (let i = 0; i < 26; i++) {
      const x = 510 - ((i * 92 + scroll * (0.22 + (i % 3) * 0.13)) % 670),
        y = (i * 67 + scroll * (0.22 + (i % 3) * 0.13) * 0.5) % 288;
      c.globalAlpha = 0.2 + (i % 3) * 0.09;
      rock(x, y, 9 + (i % 5) * 6, stage === 3, i + scroll * 0.002);
    }
  } else if (stage===1) {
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
    for (let i = -off; i < 384 + off; i++) {
      const u = scroll + i - 96;
      if (u >= 0 && u < map.width)
        c.drawImage(map, u, 0, 1, 232, i, 156 - Math.floor(i / 2), 1, 232);
    }
  }
  c.restore();
  if (clock && (!win || win > 45)) {
    const x = X(boss),
      y = Y(boss);
    if (!mini && stage === 0 && clock % 330 >= 150 && clock % 330 < 260) {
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

    c.save();
    c.translate(x, y);
    if (mini) c.scale(0.62, 0.62);
    if (light) fx.glow(0, 0, 55, stages[stage].color);
    if (!mini && stage === 0)
      for (let i = 0; i < 4; i++)
        sprite(52 + i, -17 + (i % 2) * 34, -17 + Math.floor(i / 2) * 34, 34);
    else if (stage === 1 || mini) sprite(51, 0, 0, 60);
    else rock(0, 0, 30, stage === 3, motion * 0.012);
    for (const d of [-1, 1]) {
      if (phase() > (d === -1 ? 1 : 2)) continue;
      c.save();
      c.scale(d, 1);
      if (stage === 2) {
        line(18, 0, 41, 5, "#aa6552", 10);
        rock(40, 4, 17, false, motion * 0.02);
      } else {
        c.fillStyle = stages[stage].color;
        c.beginPath();
        c.moveTo(9, -12);
        c.lineTo(49, stage === 1 ? -32 : -16);
        c.lineTo(39, 16);
        c.lineTo(15, 8);
        c.fill();
        line(22, -4, 42, -11, mint, 3);
      }
      c.restore();
    }
    rect(-8, -8, 16, 16, pink);
    rect(-4, -4, 8, 8, "white");
    c.restore();
    label("CORE " + phase(), x - 18, y + 43);
  } else
    for (const f of foes) {
      if (
        options.Shadows &&
        grounded(Math.floor(scroll + f.x + f.y), Math.round(f.y))
      )
        shadow(f);
      if (f.id >= 70) rock(X(f), Y(f), 14, f.id === 71, f.life * 0.02);
      else sprite(f.id, X(f), Y(f));
      if (options["Altitude labels"] || f.id === 37)
        label(
          f.id === 37 ? "FUEL" : String(Math.round(f.z)),
          X(f) - 6,
          Y(f) - 15,
          f.id === 37 ? mint : "white",
        );
    }
  if (
    !death &&
    options.Shadows &&
    grounded(Math.floor(scroll + ship.y), Math.round(ship.y))
  )
    shadow(ship);
  if (clock && !win) {
    rect(10, 33, 138, 3, "#405178");
    rect(77 + boss.y, 30, 5, 9, pink);
    rect(77 + ship.y, 34, 5, 7, mint);
    label("LANE", 154, 38);
  }
  for (const p of pickups) {
    const x = X(p),
      y = Y(p);
    if (light) fx.glow(x, y, 20, mint);
    rect(x - 7, y - 7, 15, 15, mint);
    label(["R", "B", "F"][p.kind], x - 3, y + 4, "#04142b");
    label(String(Math.round(p.z)), x - 6, y - 11);
  }
  fx.draw(light, options["Engine trails"]);
  const x = X(ship),
    y = Y(ship);
  if (death) {
    if (death > 74) {
      c.save();
      c.translate(x, y);
      c.rotate((100 - death) * 0.22);
      pilot(0, 0, death - 60);
      c.restore();
    } else if (death <= 65) {
      pilot(x - death * 2, y + death, 40);
      label("RELAUNCH", 166, 143, mint);
    }
  } else {
    if (light) fx.glow(x - 10, y + 5, 22, colors[skin]);
    if (barrier || immune) {
      c.strokeStyle = mint;
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, y, 18, 0, 7);
      c.stroke();
    }
    if (options["Aim line"]) line(x, y, x, y + ship.z, mint);
    if (options["Aim line"]) line(x, y, x + 230, y - 115, "#60ffcb55");
    if (!options["Hit flashing"] || immune % 8 < 5) pilot(x, y, 40);
  }
  for (const b of bolts) line(X(b), Y(b), X(b) + 10, Y(b) - 5, mint, 2);
  for (const s of shots) {
    if (light) fx.glow(X(s), Y(s), 15, pink);
    rect(X(s) - 4, Y(s) - 4, 8, 8, pink);
    rect(X(s) - 2, Y(s) - 2, 4, 4, "white");
  }
  for (const s of sparks) rect(X(s), Y(s), 3, 3, "#ffbe59");
  if (noticeTime || slow || rapid || barrier)
    label(
      noticeTime
        ? notice
        : slow
          ? "CHILLED"
          : rapid
            ? "RAPID " + Math.ceil(rapid / 60)
            : "BARRIER",
      10,
      56,
      mint,
    );
  rect(-off, 0, canvas.width, 24, "#060b20ec");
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
  rect(-off, 268, canvas.width, 20, "#060b20ef");
  label("ALT " + Math.round(ship.z), 9, 282, mint);
  label(
    clock
      ? "CORE ALT " + Math.round(boss.z)
      : frame >= distance - 300
        ? bossName() + " INBOUND"
        : stage !== 0
          ? stages[stage].name.toUpperCase()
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
