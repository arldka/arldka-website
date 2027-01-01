// Rests each landscape while it is off screen. Its clock is set before first paint by
// the inline script in Layout.astro: animations run on wall time, so they carry on
// from page to page instead of restarting.
const observer = new IntersectionObserver((entries) => {
  // Several changes can arrive at once: only the latest one counts
  const entry = entries[entries.length - 1];
  entry.target.toggleAttribute("data-offscreen", !entry.isIntersecting);
});
document.querySelectorAll(".hero, .strip").forEach((hero) => observer.observe(hero));

export {};
