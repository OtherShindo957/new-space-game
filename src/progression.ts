const badges = [
  "First kill",
  "Collect a power-up",
  "Break a patrol",
  "Clear Orbital Run",
  "Clear Ion Rift",
  "Clear Asteroid Belt",
  "Clear Frozen Orbit",
  "Clear without losing a life",
  "Buy an upgrade",
  "Earn 10,000 in one flight",
];
const nodes: [string, string, number, number][] = [
  ["Capacitor", "Fire every 7 ticks", 6, -1],
  ["Twin pulse", "Extra side bolts", 18, 0],
  ["Plating", "+25 boss shield", 6, -1],
  ["Reserve hull", "Start with four lives", 18, 2],
  ["Economy", "25% less fuel burn", 6, -1],
  ["Magnet", "Double pickup reach", 18, 4],
];
type Profile = { credits: number; earned: number[]; owned: number[] };
const data: Profile = { credits: 0, earned: [], owned: [] };
try {
  Object.assign(data, JSON.parse(localStorage.nsgPilot || "{}"));
} catch {}
export const owns = (n: number) => data.owned.includes(n);
function save() {
  try {
    localStorage.nsgPilot = JSON.stringify(data);
  } catch {}
}
export function credit(n: number) {
  data.credits += n;
  save();
}
let timer = 0;
export function award(id: number) {
  if (data.earned.includes(id)) return;
  data.earned.push(id);
  credit(3);
  const toast = document.querySelector<HTMLElement>("#toast")!;
  toast.textContent = "★ " + badges[id] + "  +3 CR";
  toast.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => (toast.hidden = true), 2300);
}
export function hangar() {
  const modal = document.querySelector<HTMLDialogElement>("#pilot")!;
  function render() {
    modal.innerHTML =
      "<nav><b>SHIP LAB · " +
      data.credits +
      " CR</b><button>Done</button></nav><p>Earn credits in regular flights. Each branch unlocks from left to right.</p>";
    modal.querySelector("button")!.onclick = () => modal.close();
    nodes.forEach(([name, detail, cost, parent], i) => {
      if (i % 2 === 0)
        modal.insertAdjacentHTML("beforeend", '<div class="branch"></div>');
      const locked = parent >= 0 && !owns(parent),
        btn = document.createElement("button");
      btn.innerHTML =
        "<b>" +
        name +
        "</b><br>" +
        detail +
        "<br>" +
        (owns(i)
          ? "Installed"
          : locked
            ? "Locked · " + cost + " CR"
            : cost + " CR");
      btn.disabled = owns(i) || locked || data.credits < cost;
      btn.onclick = () => {
        if (btn.disabled) return;
        data.credits -= cost;
        data.owned.push(i);
        award(8);
        save();
        render();
      };
      modal.lastElementChild!.append(btn);
    });
    modal.insertAdjacentHTML(
      "beforeend",
      "<h3>Achievements · " +
        data.earned.length +
        "/" +
        badges.length +
        "</h3>" +
        badges
          .map((s, i) =>
            data.earned.includes(i)
              ? "<p><b>★ " + s + "</b></p>"
              : "<p>☆ " + s + "</p>",
          )
          .join(""),
    );
  }
  render();
  modal.showModal();
}
