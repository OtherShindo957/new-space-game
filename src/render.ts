import type { snapshot } from "./main";
import { stages, type Body, type Enemy } from "./encounters";
export const X = (a: Body) => 96 + a.x + a.y,
  Y = (a: Body) => 218 - a.x / 2 + a.y / 2 - a.z;
export function render(
  t: number,
  {
    state,
    lesson,
    tip,
    kind,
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

  const accent = stages[stage].color;
  if (clock || lesson >= 0) {
    c.fillStyle = "#050c23bc";
    c.fillRect(-off, 0, canvas.width, 288);
    for (let k = -16; k <= 16; k++) {
      const col = k % 4 === 0 ? accent + "5a" : accent + "21";
      line(-off, 235 + k * 24 + off / 2, 384 + off, 43 + k * 24 - off / 2, col);
      line(-off, 47 + k * 24 - off / 2, 384 + off, 239 + k * 24 + off / 2, col);
    }
    for (const r of [66, 74, 142, 148]) {
      c.beginPath();
      c.ellipse(192, 151, r, r * 0.55, -0.28, 0, 7);
      c.strokeStyle = accent + "70";
      c.lineWidth = 1;
      c.stroke();
    }
    if (clock)
      label(
        (mini ? "PATROL" : "ARENA") + " / " + stages[stage].name.toUpperCase(),
        222,
        38,
        accent,
      );
  } else if (stage === 4) {
    const hot = frame % 360 < 75;
    if (light) fx.glow(350, 44, hot ? 290 : 150, "#ff7325");
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.arc(375, 28, 55 + ((i * 27 + frame * 0.4) % 225), 1.3, 3.4);
      c.lineWidth = hot ? 3 : 1;
      c.strokeStyle = hot ? "#ffb84172" : "#ff893a36";
      c.stroke();
    }
    if (hot) label("SOLAR FLARE / FUEL DRAIN", 115, 42, "#ffd384");
  } else if (stage === 6) {
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.ellipse(
        220,
        120,
        34 + i * 6,
        18 + i * 2,
        -0.42,
        frame * 0.01 + i,
        frame * 0.01 + i + 4.9,
      );
      c.strokeStyle = i % 2 ? "#c491ff88" : "#fcacd477";
      c.lineWidth = 2;
      c.stroke();
    }
    c.fillStyle = "#040314";
    c.beginPath();
    c.arc(220, 120, 33, 0, 7);
    c.fill();
    label("GRAVITY PULL", 142, 43, accent);
  } else if (stage === 5 || stage === 7) {
    for (let i = 0; i < 18; i++) {
      const x = ((((i * 44 - frame * 0.4) % 792) + 792) % 792) - 180;
      for (const d of [-1, 1]) {
        const y = 238 - x * 0.5 + d * (stage === 5 ? 97 : 117);
        rect(x, y, 40, 35, "#101d37");
        rect(x + 2, y + 2, 35, 27, "#27324c");
        rect(x + 5, y + 6, 23, 3, accent);
        rect(x + 6, y + 16, 19, 9, "#101a32");
      }
    }
    if (stage === 5) c.fillStyle = "#03081e65";
    if (stage === 5) c.fillRect(-off, 0, canvas.width, 288);
  } else if (stage >= 2) {
    for (let i = 0; i < 26; i++) {
      const x = 510 - ((i * 92 + scroll * (0.22 + (i % 3) * 0.13)) % 670),
        y = (i * 67 + scroll * (0.22 + (i % 3) * 0.13) * 0.5) % 288;
      c.globalAlpha = 0.2 + (i % 3) * 0.09;
      rock(x, y, 9 + (i % 5) * 6, stage === 3, i + scroll * 0.002);
    }
  } else if (stage === 1) {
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
    c.transform(1, -0.5, 0, 1, 0, 156);
    c.drawImage(map, 96 - scroll, 0);
  }
  c.restore();
  if (clock && (!win || win > 45)) {
    const x = X(boss),
      y = Y(boss);
    if (
      !mini &&
      [0, 5, 7].includes(stage) &&
      clock % 330 >= 150 &&
      clock % 330 < 260
    ) {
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
    else if (stage < 4) rock(0, 0, 30, stage === 3, motion * 0.012);
    else {
      c.save();
      c.rotate(motion * 0.008);
      const n = [12, 4, 3, 8][stage - 4];
      for (let i = 0; i < n; i++) {
        c.rotate((2 * Math.PI) / n);
        rect(-5, -31, 10, 20, accent);
        rect(-3, -28, 6, 11, "#172043");
      }
      c.restore();
      c.beginPath();
      c.arc(0, 0, 20, 0, 7);
      c.fillStyle = "#080e26";
      c.fill();
      c.strokeStyle = accent;
      c.lineWidth = 3;
      c.stroke();
    }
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
      if (f.id >= 70) {
        const x = X(f),
          y = Y(f),
          col = f.id === 71 ? "#75ffff" : "#ffcb58";
        c.fillStyle = "#080c1d";
        c.beginPath();
        c.arc(x, y, 16, 0, 7);
        c.fill();
        c.strokeStyle = col;
        c.lineWidth = 2;
        c.stroke();
        rock(x, y, 14, f.id === 71, f.life * 0.02);
        if (f.id === 72) rect(x - 7, y - 7, 14, 14, "#ff5522");
        label("!", x - 3, y + 4);
      } else sprite(f.id, X(f), Y(f));
      if (options["Altitude labels"] || f.id === 37)
        label(
          f.id === 37 ? "FUEL" : String(Math.round(f.z)),
          X(f) - 6,
          Y(f) - 19,
          f.id === 37 ? mint : "white",
        );
    }
  if (
    !clock &&
    lesson < 0 &&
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
    if (!options["Hit flashing"] || immune % 8 < 5) {
      pilot(x, y, 40);
      if (kind === 1) line(x - 9, y + 6, x - 20, y + 11, mint, 2);
      if (kind === 2) {
        line(x - 13, y - 5, x - 2, y + 9, "#a0cfff", 3);
        line(x - 2, y + 9, x + 12, y + 2, "#a0cfff", 2);
      }
      if (kind === 3)
        for (const d of [-6, 6])
          line(x - 4, y + d, x + 12, y + d - 8, "#ff9074", 2);
    }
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
  if (lesson >= 0) {
    rect(-off, 25, canvas.width, 35, "#07122fee");
    label("FLIGHT SCHOOL   " + (lesson + 1) + " / 6", 12, 37, mint);
    label(tip, 12, 52);
    if (lesson === 3 && !options["Auto-fire"])
      label("Hold Space / J / FIRE", 12, 72, mint);
    const lane = [36, ship.y, 0, 0, -40, 28][lesson];
    const alt = [ship.z, 60, ship.z, 36, 20, ship.z][lesson];
    if (lesson === 5) line(56, 198, 235, 108, "#ff3468a8", 22);
    c.strokeStyle = mint;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(96 + lane, 218 + lane / 2 - alt, 17, 0, 7);
    c.stroke();
  }
  rect(-off, 0, canvas.width, 24, "#060b20ec");
  label("HULL " + lives, 9, 16, mint);
  label(String(score).padStart(6, "0"), 330, 16);
  label(clock ? bossName().slice(0, 8) + " " + phase() : "FUEL", 80, 16);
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
