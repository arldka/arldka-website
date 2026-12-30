// The saved theme is applied before first paint by the inline script in Layout.astro.
// This handles the buttons that switch it (header icon and the scene's sunset control).
const root = document.documentElement;
const isDark = () => root.dataset.theme === "dark";

function sync() {
  // The scene's controls label themselves in CSS; the header button reports a state
  document.querySelectorAll("[data-theme-toggle][aria-pressed], .theme-toggle").forEach((button) => {
    button.setAttribute("aria-pressed", String(isDark()));
  });
}

function apply(dark: boolean) {
  if (dark) root.dataset.theme = "dark";
  else delete root.dataset.theme;
  sync();
}

// The sun and moon always turn forward, half a circle per switch (see HeroScene)
let turn: number | undefined;

document.addEventListener("click", (event) => {
  if (!(event.target as Element).closest("[data-theme-toggle]")) return;
  const dark = !isDark();
  turn = (turn ?? (isDark() ? 180 : 0)) + 180;
  root.style.setProperty("--turn", `${turn}deg`);
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch (_) {}
  apply(dark);
});

// A page restored by back/forward may predate the last theme change
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  turn = undefined;
  root.style.removeProperty("--turn");
  try {
    apply(localStorage.getItem("theme") === "dark");
  } catch (_) {}
});

sync();

export {};
