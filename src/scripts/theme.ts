// The saved theme is applied before first paint by the inline script in Layout.astro.
// This handles the buttons that switch it (header icon and the scene's sunset control).
const root = document.documentElement;
const isDark = () => root.dataset.theme === "dark";

function sync() {
  document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]").forEach((button) => {
    const { toDark, toLight } = button.dataset;
    // Either a fixed name with a pressed state, or a label that says what happens next
    if (toDark && toLight) button.textContent = isDark() ? toLight : toDark;
    else button.setAttribute("aria-pressed", String(isDark()));
  });
}

function apply(dark: boolean) {
  if (dark) root.dataset.theme = "dark";
  else delete root.dataset.theme;
  sync();
}

document.addEventListener("click", (event) => {
  if (!(event.target as Element).closest("[data-theme-toggle]")) return;
  const dark = !isDark();
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch (_) {}
  apply(dark);
});

// A page restored by back/forward may predate the last theme change
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  try {
    apply(localStorage.getItem("theme") === "dark");
  } catch (_) {}
});

sync();
