// Rests the scene while it is off screen. Its clock is set before first paint by
// the inline script in Layout.astro: animations run on wall time, so they carry on
// from page to page instead of restarting.
const observer = new IntersectionObserver(([entry]) => {
  entry.target.toggleAttribute("data-offscreen", !entry.isIntersecting);
});
document.querySelectorAll(".hero").forEach((hero) => observer.observe(hero));

export {};
