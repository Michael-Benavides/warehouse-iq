(() => {
  // ripple
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-ripple]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--rx', ((e.clientX - r.left) / r.width) * 100 + '%');
    el.style.setProperty('--ry', ((e.clientY - r.top) / r.height) * 100 + '%');
    el.classList.remove('rippling');
    void el.offsetWidth;
    el.classList.add('rippling');
  });

  // typewriter
  const tw = document.querySelector('.typewriter');
  if (tw && tw.dataset.text) {
    const text = tw.dataset.text;
    let i = 0;
    const timer = setInterval(() => {
      tw.textContent = text.slice(0, i++);
      if (i > text.length) clearInterval(timer);
    }, 32);
  }

  // animated counters
  const counters = document.querySelectorAll('.metric-value[data-count], .metric-value [data-count]');
  counters.forEach((c) => {
    const target = Number(c.dataset.count || 0);
    const start = 0;
    const duration = 800;
    const t0 = performance.now();
    function step(t) {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(start + (target - start) * eased);
      c.textContent = v.toLocaleString();
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });

  // toast helper
  window.toast = (msg) => {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    root.appendChild(t);
    setTimeout(() => {
      t.classList.add('out');
      setTimeout(() => t.remove(), 360);
    }, 2400);
  };
})();

