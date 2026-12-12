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
  "Clear Solar Storm",
  "Clear Abandoned Station",
  "Clear Black Hole",
  "Clear Final Frontier",
  "Complete flight school",
  "Win on Hard or Nightmare",
  "Win on Nightmare",
  "Clear all eight routes",
  "Install every upgrade",
  "Collect five pickups in one flight",
];
const nodes: [string, string, number, number][] = [
  ["Capacitor", "Faster fire", 6, -1],
  ["Twin pulse", "Extra side bolts", 18, 0],
  ["Plating", "+25 boss shield", 6, -1],
  ["Reserve hull", "Start with four lives", 18, 2],
  ["Economy", "25% less fuel burn", 6, -1],
  ["Magnet", "Double pickup reach", 18, 4],
  ["Battery", "12s rapid fire", 24, -1],
  ["Overdrive", "Triple-speed rapid fire", 50, 6],
  ["Deflector", "Start with a barrier", 32, -1],
  ["Recovery", "Longer respawn protection", 44, 8],
  ["Salvage", "Double enemy credits", 35, -1],
  ["Cryo lining", "Half chill duration", 45, 10],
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
  if (
    id !== 17 &&
    [3, 4, 5, 6, 10, 11, 12, 13].every((i) => data.earned.includes(i))
  )
    award(17);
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
        if (data.owned.length === nodes.length) award(18);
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
