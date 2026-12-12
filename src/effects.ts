type Point = { x: number; y: number };
export class Effects {
  trails: Point[] = [];
  blasts: (Point & { age: number; size: number })[] = [];
  constructor(private c: CanvasRenderingContext2D) {}
  reset() {
    this.trails = [];
    this.blasts = [];
  }
  explode(x: number, y: number, size = 22) {
    this.blasts.push({ x, y, age: 0, size });
  }
  tick() {
    for (const t of this.trails) {
      t.x -= 2;
      t.y++;
    }
    this.trails = this.trails.slice(-14);
    this.blasts = this.blasts.filter((b) => ++b.age < 38);
  }
  glow(x: number, y: number, r: number, col: string) {
    const c = this.c,
      g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col + "bd");
    g.addColorStop(1, col + "00");
    c.save();
    c.globalCompositeOperation = "lighter";
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  draw(light: boolean, trails: boolean) {
    const c = this.c;
    c.save();
    if (trails)
      this.trails.forEach((t, i) => {
        c.globalAlpha = (i + 1) / 16;
        c.fillStyle = i > 9 ? "#eaffff" : "#25caff";
        c.fillRect(t.x, t.y, 2 + i * 0.3, 1 + i * 0.19);
      });
    for (const b of this.blasts) {
      const p = b.age / 38,
        r = b.size * Math.sqrt(p + 0.01);
      c.globalAlpha = 1 - p;
      if (light) this.glow(b.x, b.y, 2 * r, "#ff6921");
      c.strokeStyle = "#ffe39b";
      c.lineWidth = 3 * (1 - p);
      c.beginPath();
      c.arc(b.x, b.y, r, 0, Math.PI * 2);
      c.stroke();
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4 + p,
          w = (1 - p) * (4 + (i % 5));
        c.fillStyle = p < 0.22 ? "#fff7b1" : i % 2 ? "#ff9534" : "#fc4c44";
        c.fillRect(
          b.x + r * Math.cos(a) * 0.8 - w / 2,
          b.y + r * Math.sin(a) * 0.8 - w / 2,
          w,
          w,
        );
      }
    }
    c.restore();
  }
  sky(t: number, w: number, col: string, rich: boolean, menu: boolean) {
    const c = this.c,
      off = (w - 384) / 2;
    c.fillStyle = "#05091b";
    c.fillRect(-off, 0, w, 288);
    if (rich) {
      this.glow(286, 119, 225, col);
      const x = menu ? 289 : 330 + Math.cos(t * 0.00014) * 32,
        y = menu ? 126 : 102,
        r = menu ? 65 : 48;
      c.save();
      c.translate(x, y);
      c.rotate(-0.36);
      c.strokeStyle = col + "99";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(0, 0, r * 1.64, r * 0.34, 0, 0, 7);
      c.stroke();
      const g = c.createLinearGradient(0, -r, 0, r);
      g.addColorStop(0, menu ? "#ffcc77" : col);
      g.addColorStop(0.52, menu ? "#ff5972" : "#2e3969");
      g.addColorStop(1, "#121233");
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, r, 0, 7);
      c.fill();
      c.strokeStyle = "#ffdff0aa";
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(0, 0, r * 1.64, r * 0.34, 0, 0, Math.PI);
      c.stroke();
      c.restore();
    }
    for (let i = 1; i <= 185; i++) {
      const d = rich ? 1 + (i % 3) : 1,
        x = (i * 193.37 + t * 0.003 * d * d) % w;
      c.fillStyle = ["", "#58648b", "#acbcef", "#ffffff"][d];
      c.fillRect(
        w - off - x,
        (i * i * 23.17 + x * 0.5) % 288,
        i % 12 ? 1 : 2,
        1,
      );
    }
  }
}
