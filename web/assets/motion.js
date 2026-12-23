(() => {
  const R = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const bounce = t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; };
  // progress of a tall pinned section: 0 when its top reaches the top of the screen, 1 when its bottom reaches the bottom
  const prog = el => { const r = el.getBoundingClientRect(), span = r.height - innerHeight; return span <= 0 ? clamp(-r.top / innerHeight) : clamp(-r.top / span); };
  const fns = []; let ticking = false;
  const run = () => { ticking = false; for (const f of fns) f(); };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
  const onFrame = f => { fns.push(f); req(); };
  const reveal = (sel, cls = 'in', opts = { threshold: .18 }) => {
    const els = [...document.querySelectorAll(sel)];
    if (R) { els.forEach(e => e.classList.add(cls)); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add(cls); io.unobserve(e.target); } }), opts);
    els.forEach(e => io.observe(e));
  };
  // Scroll helpers shared by the landing page.
  window.kit = { R, clamp, lerp, seg, ease, bounce, prog, onFrame, reveal };
})();
