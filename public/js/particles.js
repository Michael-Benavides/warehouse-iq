(() => {
  const canvas = document.getElementById('particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0;
  function resize() {
    w = canvas.width = Math.floor(window.innerWidth * devicePixelRatio);
    h = canvas.height = Math.floor(window.innerHeight * devicePixelRatio);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
  }
  window.addEventListener('resize', resize);
  resize();

  const COUNT = Math.min(110, Math.floor((window.innerWidth * window.innerHeight) / 18000));
  const pts = [];
  for (let i = 0; i < COUNT; i++) {
    pts.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35 * devicePixelRatio,
      vy: (Math.random() - 0.5) * 0.35 * devicePixelRatio,
      r: (1.2 + Math.random() * 2.2) * devicePixelRatio,
    });
  }

  let mx = w / 2, my = h / 2;
  window.addEventListener('mousemove', (e) => {
    mx = e.clientX * devicePixelRatio;
    my = e.clientY * devicePixelRatio;
  });

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const maxDist = 160 * devicePixelRatio;
    // lines
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d < maxDist) {
          const alpha = (1 - d / maxDist) * 0.14;
          const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
          grad.addColorStop(0, `rgba(168,85,247,${alpha})`);
          grad.addColorStop(1, `rgba(236,72,153,${alpha})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1 * devicePixelRatio;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    // points
    for (const p of pts) {
      const dm = Math.hypot(p.x - mx, p.y - my);
      const glow = Math.max(0, 1 - dm / (260 * devicePixelRatio));
      ctx.fillStyle = `rgba(241,245,249,${0.35 + glow * 0.35})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function tick() {
    for (const p of pts) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      // slight attraction to mouse
      const dx = mx - p.x, dy = my - p.y;
      p.vx += dx * 0.0000004;
      p.vy += dy * 0.0000004;
    }
    draw();
    requestAnimationFrame(tick);
  }
  tick();
})();

