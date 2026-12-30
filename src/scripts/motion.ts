// The "Pause motion" button, and resting the scene while it is off screen.
// The scene's clock is set before first paint by the inline script in Layout.astro:
// animations run on wall time minus the time spent paused, so they carry on from
// page to page instead of restarting.
const root = document.documentElement;

const read = (key: string) => {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch (_) {
    return 0;
  }
};

document.addEventListener("click", (event) => {
  if (!(event.target as Element).closest("[data-motion-toggle]")) return;
  const pause = root.dataset.motion !== "paused";
  if (pause) root.dataset.motion = "paused";
  else delete root.dataset.motion;

  try {
    if (pause) localStorage.setItem("motion-paused", String(Date.now()));
    else {
      const since = read("motion-paused");
      if (since) localStorage.setItem("motion-skew", String(read("motion-skew") + Date.now() - since));
      localStorage.removeItem("motion-paused");
    }
  } catch (_) {}
});

const observer = new IntersectionObserver(([entry]) => {
  entry.target.toggleAttribute("data-offscreen", !entry.isIntersecting);
});
document.querySelectorAll(".hero").forEach((hero) => observer.observe(hero));

export {};
