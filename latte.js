// ---------- Latte art ----------
//
// This uses the maths of paper marbling. The coffee is a circle of radius 1. Each pour is
// an outline made of points. A new pour pushes every point that is already there outwards,
// by just enough to make room for the new milk. Pulling through drags the nearby points
// along. Nothing is ever painted over, which is why the layers stay crisp.

(function latteArt() {
  const canvas = document.getElementById('coffee');
  const ctx = canvas.getContext('2d');
  const says = document.getElementById('pour-says');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const FULL = 0.62;               // how much milk fits, as a share of the surface

  let shapes = [];                 // {milk: true or false, points: [x, y, x, y, ...]}
  let specks = [];                 // tiny dots in the crema that move with everything else
  let poured = 0;
  let queue = [];                  // moves still to be made, in order
  let size = 0, base = null;

  // --- Moving the surface ---

  // Things slow down near the rim so the milk stays in the cup.
  function give(x, y) {
    const m = Math.hypot(x, y);
    return m < 0.7 ? 1 : m >= 1 ? 0 : 1 - ((m - 0.7) / 0.3) ** 2;
  }

  function moveAll(shift) {
    for (const s of shapes) shift(s.points);
    shift(specks);
  }

  // Make room for `extra` more milk (measured as radius squared) at cx, cy.
  function push(cx, cy, extra) {
    moveAll(p => {
      for (let i = 0; i < p.length; i += 2) {
        const dx = p[i] - cx, dy = p[i + 1] - cy, d2 = dx * dx + dy * dy;
        if (d2 < 1e-9) continue;
        const k = (Math.sqrt(1 + extra / d2) - 1) * give(p[i], p[i + 1]);
        p[i] += dx * k; p[i + 1] += dy * k;
      }
    });
  }

  // Drag whatever is near x, y along by vx, vy.
  function drag(x, y, vx, vy, width, grip) {
    const w2 = width * width;
    moveAll(p => {
      for (let i = 0; i < p.length; i += 2) {
        const dx = p[i] - x, dy = p[i + 1] - y, d2 = dx * dx + dy * dy;
        if (d2 > w2 * 9) continue;
        const k = Math.exp(-d2 / w2) * grip * give(p[i], p[i + 1]);
        p[i] += vx * k; p[i + 1] += vy * k;
      }
    });
  }

  function pullBetween(x0, y0, x1, y1, width, grip) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (width * 0.2)));
    const vx = (x1 - x0) / steps, vy = (y1 - y0) / steps;
    for (let i = 0; i < steps; i++) drag(x0 + vx * (i + 0.5), y0 + vy * (i + 0.5), vx, vy, width, grip);
    tidy();
  }

  function newShape(cx, cy, milk) {
    const points = [];
    for (let i = 0; i < 90; i++) {
      const a = i / 90 * Math.PI * 2;
      points.push(cx + Math.cos(a) * 0.004, cy + Math.sin(a) * 0.004);
    }
    shapes.push({ milk, points });
  }

  // Add points where an outline has stretched, and drop them where it has bunched up.
  function tidy() {
    for (const s of shapes) {
      const p = s.points, out = [];
      for (let i = 0; i < p.length; i += 2) {
        const j = (i + 2) % p.length, gap = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
        if (gap < 0.0025 && p.length > 120 && i % 4 === 0) continue;
        out.push(p[i], p[i + 1]);
        const extra = Math.min(8, Math.floor(gap / 0.022));
        for (let n = 1; n <= extra; n++) {
          const t = n / (extra + 1);
          out.push(p[i] + (p[j] - p[i]) * t, p[i + 1] + (p[j + 1] - p[i + 1]) * t);
        }
      }
      s.points = out;
    }
  }

  // --- Moves that take time: pouring, and pulling the spout through ---

  // Each milk pour starts with a drop of plain coffee, which ends up as the thin dark
  // line between this layer of milk and the last one.
  function pour(x, y, r, line = 0.18) {
    let done = 0, stage = 0;
    return dt => {
      if (stage === 0) { newShape(x, y, false); push(x, y, line * line); newShape(x, y, true); stage = 1; }
      const add = Math.min(r * r - done, dt * 0.2);
      push(x, y, add); done += add; poured += add; tidy();
      return done >= r * r - 1e-6;
    };
  }
  function pull(x0, y0, x1, y1, width, grip) {
    const length = Math.hypot(x1 - x0, y1 - y0);
    let at = 0;
    return dt => {
      const next = Math.min(length, at + dt * 2.2);
      const a = at / length, b = next / length;
      pullBetween(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b, width, grip);
      at = next;
      return at >= length;
    };
  }

  const PATTERNS = {
    heart: () => [pour(0, -0.06, 0.4), pour(0, -0.1, 0.36, 0.13), pull(0, -0.95, 0, 0.66, 0.14, 0.72)],
    tulip: () => [pour(0, 0.2, 0.36), pour(0, -0.06, 0.31), pour(0, -0.3, 0.27), pour(0, -0.5, 0.23), pull(0, -0.98, 0, 0.8, 0.07, 0.74)],
    fern: () => {
      const moves = [];
      for (let i = 0; i < 8; i++) moves.push(pour((i % 2 ? 1 : -1) * 0.07, 0.42 - i * 0.135, 0.25 - i * 0.012, 0.14));
      moves.push(pull(0, -0.98, 0, 0.88, 0.05, 0.78));
      return moves;
    },
    fresh: () => [],
  };
  const SAYS = {
    heart: 'One heart. Press on the coffee to add more milk.',
    tulip: 'One tulip. Press on the coffee to add more milk.',
    fern: 'One fern. Press on the coffee to add more milk.',
    fresh: 'A fresh cup. Press to pour milk, and drag to pull it through.',
  };

  function freshCup() {
    shapes = []; poured = 0; queue = [];
    specks = [];
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.97;
      specks.push(Math.cos(a) * r, Math.sin(a) * r);
    }
  }

  function make(name) {
    freshCup();
    queue = PATTERNS[name]();
    if (calm.matches) { for (const move of queue) while (!move(0.05)); queue = []; draw(); }
    else start();
  }

  // --- Drawing ---

  function resize() {
    const wide = canvas.clientWidth;
    if (!wide) return;
    size = Math.round(wide * Math.min(devicePixelRatio || 1, 2));
    canvas.width = canvas.height = size;
    base = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    base.addColorStop(0, '#B26A34'); base.addColorStop(0.62, '#9C5527'); base.addColorStop(0.9, '#6E3318'); base.addColorStop(1, '#4A1F12');
    draw();
  }

  function draw() {
    if (!size) return;
    ctx.setTransform(size / 2, 0, 0, size / 2, size / 2, size / 2);
    ctx.clearRect(-1, -1, 2, 2);
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.clip();
    ctx.fillStyle = base; ctx.fillRect(-1, -1, 2, 2);

    ctx.lineJoin = 'round';
    for (const s of shapes) {
      const p = s.points;
      ctx.beginPath();
      ctx.moveTo((p[0] + p[2]) / 2, (p[1] + p[3]) / 2);
      for (let i = 2; i <= p.length; i += 2) {
        const a = i % p.length, b = (i + 2) % p.length;
        ctx.quadraticCurveTo(p[a], p[a + 1], (p[a] + p[b]) / 2, (p[a + 1] + p[b + 1]) / 2);
      }
      if (s.milk) {
        ctx.strokeStyle = 'rgba(226,170,112,.75)'; ctx.lineWidth = 0.02; ctx.stroke();
        ctx.fillStyle = '#FFF4E3';
      } else ctx.fillStyle = base;
      ctx.fill();
    }
    for (let i = 0; i < specks.length; i += 2) {
      ctx.fillStyle = i % 6 ? 'rgba(240,190,130,.42)' : 'rgba(70,28,12,.35)';
      ctx.beginPath(); ctx.arc(specks[i], specks[i + 1], 0.003 + (i % 7) * 0.0009, 0, 7); ctx.fill();
    }
    // The wall of the cup throws a shadow on one side.
    ctx.strokeStyle = 'rgba(40,14,6,.3)'; ctx.lineWidth = 0.09;
    ctx.beginPath(); ctx.arc(0.035, 0.045, 1.02, 0, 7); ctx.stroke();
    ctx.restore();
  }

  let running = false, before = 0;
  function start() {
    if (running) return;
    running = true; before = performance.now();
    requestAnimationFrame(frame);
  }
  function frame(now) {
    // The first frame's clock can read earlier than start() did, so never go below zero.
    const dt = Math.max(0, Math.min(0.04, (now - before) / 1000));
    before = now;
    if (queue.length && queue[0](dt)) queue.shift();
    draw();
    if (queue.length) requestAnimationFrame(frame); else running = false;
  }

  // --- Your own hand ---

  let hand = null;                 // {x, y, timer, pouring}
  const spot = e => {
    const b = canvas.getBoundingClientRect();
    return { x: (e.clientX - b.left) / b.width * 2 - 1, y: (e.clientY - b.top) / b.height * 2 - 1 };
  };

  function holdPour(x, y) {
    const me = hand;
    const go = pour(x, y, 0.42, 0.14);
    let time = 0;
    return dt => {
      time += dt;
      const finished = go(dt * 0.8);
      if (poured > FULL) { says.textContent = 'That’s a full cup. Pick Fresh cup to start again.'; return true; }
      return finished || (time > 0.13 && me.up);
    };
  }

  canvas.addEventListener('pointerdown', e => {
    if (e.button) return;
    const p = spot(e);
    if (Math.hypot(p.x, p.y) > 0.97) return;
    queue = [];
    const me = hand = { ...p, up: false, pulling: false };
    canvas.setPointerCapture(e.pointerId);
    // Wait a moment, in case this is the start of a drag or a scroll.
    me.timer = setTimeout(() => {
      me.timer = 0;
      if (poured > FULL) { says.textContent = 'That’s a full cup. Pick Fresh cup to start again.'; return; }
      queue.push(holdPour(me.x, me.y)); start();
    }, 110);
  });
  canvas.addEventListener('pointermove', e => {
    if (!hand || hand.up) return;
    const p = spot(e);
    const far = Math.hypot(p.x - hand.x, p.y - hand.y);
    // A finger has to move further than a mouse, so that scrolling past doesn't smear the milk.
    if (!hand.pulling && far < (e.pointerType === 'mouse' ? 0.035 : 0.15)) return;
    if (!hand.pulling) { clearTimeout(hand.timer); queue = []; hand.pulling = true; }
    pullBetween(hand.x, hand.y, p.x, p.y, 0.085, 0.8);
    hand.x = p.x; hand.y = p.y;
    if (!running) draw();
  });
  canvas.addEventListener('pointerup', () => { if (hand) hand.up = true; });
  canvas.addEventListener('pointercancel', () => { if (hand) { clearTimeout(hand.timer); hand.up = true; } });

  document.getElementById('pour').addEventListener('click', e => {
    const name = e.target.dataset.pattern;
    if (!name) return;
    make(name);
    if (name === 'fresh') draw();
    says.textContent = SAYS[name];
  });

  new ResizeObserver(resize).observe(canvas);
  resize();
  make('tulip');
})();
