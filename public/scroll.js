import Lenis from './vendor/lenis.mjs';
const lenis = new Lenis({ lerp: 0.07, wheelMultiplier: 1, smoothWheel: true });
(function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', ev => {
  const id = a.getAttribute('href');
  if (id.length > 1 && document.querySelector(id)) { ev.preventDefault(); lenis.scrollTo(id, { duration: 1.4 }); }
}));
