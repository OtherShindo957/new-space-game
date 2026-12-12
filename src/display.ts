export function initDisplay() {
  const root = document.documentElement,
    btn = document.querySelector<HTMLButtonElement>("#full")!;
  function sync() {
    const active =
      !!document.fullscreenElement || root.classList.contains("immersive");
    btn.textContent = active ? "⤡" : "⤢";
    btn.setAttribute("aria-label", active ? "Exit fullscreen" : "Fullscreen");
  }
  btn.onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (root.classList.contains("immersive"))
      root.classList.remove("immersive");
    else
      try {
        await root.requestFullscreen();
      } catch {
        root.classList.add("immersive");
      }
    sync();
  };
  document.addEventListener("fullscreenchange", sync);
  sync();
}
