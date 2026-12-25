// ---------- Latte art ----------
//
// This uses the maths of paper marbling. The coffee is a circle of radius 1. Each pour is
// an outline made of points. A new pour pushes every point that is already there outwards,
// by just enough to make room for the new milk. Pulling through drags the nearby points
// along. Nothing is ever painted over, which is why the layers stay crisp.

class Cup {
  constructor() { this.empty(); }

  empty() {
    this.shapes = [];              // {milk: true or false, points: [x, y, x, y, ...]}
    this.specks = [];              // tiny dots in the crema that move with everything else
    this.poured = 0;               // how much milk is in, as a share of the surface
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.97;
      this.specks.push(Math.cos(a) * r, Math.sin(a) * r);
    }
  }

  copy() { return { shapes: this.shapes.map(s => ({ milk: s.milk, points: s.points.slice() })), specks: this.specks.slice(), poured: this.poured }; }
  put(saved) { Object.assign(this, saved); }

  // Things slow down near the rim so the milk stays in the cup.
  static give(x, y) {
    const m = Math.hypot(x, y);
    return m < 0.7 ? 1 : m >= 1 ? 0 : 1 - ((m - 0.7) / 0.3) ** 2;
  }

  moveAll(shift) {
    for (const s of this.shapes) shift(s.points);
    shift(this.specks);
  }

  // Make room for `extra` more milk (measured as radius squared) at cx, cy.
  push(cx, cy, extra) {
    this.moveAll(p => {
      for (let i = 0; i < p.length; i += 2) {
        const dx = p[i] - cx, dy = p[i + 1] - cy, d2 = dx * dx + dy * dy;
        if (d2 < 1e-9) continue;
        const k = (Math.sqrt(1 + extra / d2) - 1) * Cup.give(p[i], p[i + 1]);
        p[i] += dx * k; p[i + 1] += dy * k;
      }
    });
  }

  // Drag whatever is near the line from x0, y0 to x1, y1 along with it.
  pullBetween(x0, y0, x1, y1, width, grip) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (width * 0.2)));
    const vx = (x1 - x0) / steps, vy = (y1 - y0) / steps, w2 = width * width;
    for (let n = 0; n < steps; n++) {
      const x = x0 + vx * (n + 0.5), y = y0 + vy * (n + 0.5);
      this.moveAll(p => {
        for (let i = 0; i < p.length; i += 2) {
          const dx = p[i] - x, dy = p[i + 1] - y, d2 = dx * dx + dy * dy;
          if (d2 > w2 * 9) continue;
          const k = Math.exp(-d2 / w2) * grip * Cup.give(p[i], p[i + 1]);
          p[i] += vx * k; p[i + 1] += vy * k;
        }
      });
    }
    this.tidy();
  }

  newShape(cx, cy, milk) {
    const points = [];
    for (let i = 0; i < 90; i++) {
      const a = i / 90 * Math.PI * 2;
      points.push(cx + Math.cos(a) * 0.004, cy + Math.sin(a) * 0.004);
    }
    this.shapes.push({ milk, points });
  }

  // Add points where an outline has stretched, and drop them where it has bunched up.
  tidy() {
    for (const s of this.shapes) {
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

  // --- Moves that take time. Each returns a function to call with the seconds that passed;
  //     it answers true when the move is finished. ---

  // Each milk pour starts with a drop of plain coffee, which ends up as the thin dark
  // line between this layer of milk and the last one.
  pour(x, y, r, line = 0.18) {
    let done = 0, started = false;
    return dt => {
      if (!started) { this.newShape(x, y, false); this.push(x, y, line * line); this.newShape(x, y, true); started = true; }
      const add = Math.min(r * r - done, dt * 0.2);
      this.push(x, y, add); done += add; this.poured += add; this.tidy();
      return done >= r * r - 1e-6;
    };
  }

  pull(x0, y0, x1, y1, width = 0.085, grip = 0.8) {
    const length = Math.hypot(x1 - x0, y1 - y0);
    let at = 0;
    return dt => {
      const next = Math.min(length, at + dt * 2.2), a = at / length, b = next / length;
      this.pullBetween(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b, width, grip);
      at = next;
      return at >= length;
    };
  }

  // Turn a recipe into moves, tilting the whole thing by `turn` if asked.
  moves(recipe, turn = 0) {
    const c = Math.cos(turn), s = Math.sin(turn), at = (x, y) => [x * c - y * s, x * s + y * c];
    return recipe.map(([kind, a, b, d, e, ...rest]) => kind === 'pour'
      ? this.pour(...at(a, b), d, e) : this.pull(...at(a, b), ...at(d, e), ...rest));
  }

  finish(moves) { for (const move of moves) while (!move(0.05)); }

  outline(ctx, p) {
    ctx.beginPath();
    ctx.moveTo((p[0] + p[2]) / 2, (p[1] + p[3]) / 2);
    for (let i = 2; i <= p.length; i += 2) {
      const a = i % p.length, b = (i + 2) % p.length;
      ctx.quadraticCurveTo(p[a], p[a + 1], (p[a] + p[b]) / 2, (p[a + 1] + p[b + 1]) / 2);
    }
  }

  draw(canvas) {
    const size = canvas.width, ctx = canvas.getContext('2d');
    const base = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    base.addColorStop(0, '#B26A34'); base.addColorStop(0.62, '#9C5527'); base.addColorStop(0.9, '#6E3318'); base.addColorStop(1, '#4A1F12');
    ctx.setTransform(size / 2, 0, 0, size / 2, size / 2, size / 2);
    ctx.clearRect(-1, -1, 2, 2);
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.clip();
    ctx.fillStyle = base; ctx.fillRect(-1, -1, 2, 2);
    ctx.lineJoin = 'round';
    for (const s of this.shapes) {
      this.outline(ctx, s.points);
      if (s.milk) { ctx.strokeStyle = 'rgba(226,170,112,.75)'; ctx.lineWidth = 0.02; ctx.stroke(); }
      ctx.fillStyle = s.milk ? '#FFF4E3' : base;
      ctx.fill();
    }
    for (let i = 0; i < this.specks.length; i += 2) {
      ctx.fillStyle = i % 6 ? 'rgba(240,190,130,.42)' : 'rgba(70,28,12,.35)';
      ctx.beginPath(); ctx.arc(this.specks[i], this.specks[i + 1], 0.003 + (i % 7) * 0.0009, 0, 7); ctx.fill();
    }
    // The wall of the cup throws a shadow on one side.
    ctx.strokeStyle = 'rgba(40,14,6,.3)'; ctx.lineWidth = 0.09;
    ctx.beginPath(); ctx.arc(0.035, 0.045, 1.02, 0, 7); ctx.stroke();
    ctx.restore();
  }

  // Where the milk is, on a small grid. Used to mark one cup against another.
  grid() {
    const n = 72, c = Cup.tiny ||= Object.assign(document.createElement('canvas'), { width: n, height: n });
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, n, n);
    ctx.setTransform(n / 2, 0, 0, n / 2, n / 2, n / 2);
    for (const s of this.shapes) { this.outline(ctx, s.points); ctx.fillStyle = s.milk ? '#fff' : '#000'; ctx.fill(); }
    const data = ctx.getImageData(0, 0, n, n).data;
    return Array.from({ length: n * n }, (_, i) => data[i * 4] > 127);
  }

}

// --- Patterns. ['pour', x, y, size, dark line] and ['pull', from x, y, to x, y, width, grip] ---

const petals = n => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2; return ['pull', Math.cos(a) * 0.95, Math.sin(a) * 0.95, Math.cos(a) * 0.12, Math.sin(a) * 0.12]; });
const RECIPES = {
  heart: [['pour', 0, -0.06, 0.4], ['pour', 0, -0.1, 0.36, 0.13], ['pull', 0, -0.95, 0, 0.66, 0.14, 0.72]],
  tulip: [['pour', 0, 0.2, 0.36], ['pour', 0, -0.06, 0.31], ['pour', 0, -0.3, 0.27], ['pour', 0, -0.5, 0.23], ['pull', 0, -0.98, 0, 0.8, 0.07, 0.74]],
  fern: [...Array.from({ length: 8 }, (_, i) => ['pour', (i % 2 ? 1 : -1) * 0.07, 0.42 - i * 0.135, 0.25 - i * 0.012, 0.14]), ['pull', 0, -0.98, 0, 0.88, 0.05, 0.78]],
  flower: [['pour', 0, 0, 0.42, 0.14], ['pour', 0, 0, 0.34, 0.14], ...petals(6)],
  hearts: [['pour', -0.4, -0.05, 0.3, 0.14], ['pour', 0.4, -0.05, 0.3, 0.14], ['pull', -0.4, -0.75, -0.4, 0.55], ['pull', 0.4, -0.75, 0.4, 0.55]],
};

// Today's pour goes round this list. All of them can be made by hand.
const POURS = [
  { name: 'a heart', recipe: [['pour', 0, -0.05, 0.42, 0.14], ['pull', 0, -0.95, 0, 0.75]] },
  { name: 'rings', recipe: [['pour', 0, 0, 0.32, 0.14], ['pour', 0, 0, 0.3, 0.14], ['pour', 0, 0, 0.24, 0.14]] },
  { name: 'two hearts', recipe: RECIPES.hearts },
  { name: 'a comet', recipe: [['pour', 0, -0.45, 0.32, 0.14], ['pull', 0, -0.95, 0, 0.9]], turn: -0.8 },
  { name: 'a tulip', recipe: [['pour', 0, 0.2, 0.34, 0.14], ['pour', 0, -0.12, 0.3, 0.14], ['pour', 0, -0.42, 0.25, 0.14], ['pull', 0, -0.95, 0, 0.8]] },
  { name: 'a flower', recipe: [['pour', 0, 0, 0.42, 0.14], ...petals(5)] },
  { name: 'three pebbles', recipe: [['pour', 0, -0.42, 0.26, 0.14], ['pour', -0.4, 0.28, 0.26, 0.14], ['pour', 0.4, 0.28, 0.26, 0.14]] },
  { name: 'a sideways heart', recipe: [['pour', 0, -0.05, 0.42, 0.14], ['pull', 0, -0.95, 0, 0.75]], turn: -Math.PI / 2 },
];

// Marks a cup against a pattern, from 0 to 100. Any blob of milk covers most of a heart, so
// the parts that make it a heart (the notch and the point) count nine times as much, and
// whatever a plain round blob would get is worth only 40.
class Goal {
  constructor({ recipe, turn }) {
    this.cup = new Cup();
    this.cup.finish(this.cup.moves(recipe, turn));
    this.grid = this.cup.grid();
    this.middle = Goal.middle(this.grid);
    const { x, y, count } = this.middle;
    this.worth = this.grid.map((milk, i) => milk !== ((i % 72 - x) ** 2 + (Math.floor(i / 72) - y) ** 2 <= count / Math.PI) ? 9 : 1);
  }

  // The best a plain round blob could do. Worked out the first time it's needed.
  get blob() {
    return this.plainBest ??= Math.max(...[0.25, 0.33, 0.42, 0.5].map(r => {
      const plain = new Cup();
      plain.finish([plain.pour(0, 0, r, 0.14)]);
      return this.raw(plain.grid());
    }));
  }

  static middle(grid) {
    let x = 0, y = 0, count = 0;
    grid.forEach((milk, i) => { if (milk) { x += i % 72; y += Math.floor(i / 72); count++; } });
    return { x: x / count || 0, y: y / count || 0, count };
  }

  // Shared milk over all the milk, after nudging the cup a little so near misses line up.
  raw(grid) {
    const its = Goal.middle(grid), nudge = d => Math.max(-5, Math.min(5, Math.round(d)));
    if (!its.count) return 0;
    const dx = nudge(its.x - this.middle.x), dy = nudge(its.y - this.middle.y);
    let both = 0, all = 0;
    this.grid.forEach((milk, i) => {
      const x = i % 72 + dx, y = Math.floor(i / 72) + dy;
      const theirs = x >= 0 && y >= 0 && x < 72 && y < 72 && grid[y * 72 + x];
      if (milk && theirs) both += this.worth[i];
      all += this.worth[i] * (Number(milk) + Number(theirs));
    });
    return 2 * both / all;
  }

  score(cup) {
    const raw = this.raw(cup.grid()), blob = this.blob;
    return Math.round(raw <= blob ? 40 * raw / blob : 40 + 60 * (raw - blob) / (1 - blob));
  }
}

afterPaint(function atTheCup() {
  const FULL = 0.62;               // as much milk as the cup takes
  const GOOD = 55;                 // the match that earns a stamp
  const canvas = document.getElementById('coffee');
  const says = document.getElementById('pour-says');
  const undo = document.getElementById('undo');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const cup = new Cup();
  let queue = [];                  // moves still to be made, in order
  let past = [];                   // earlier states of a cup you're pouring yourself
  let mine = false;                // did you pour what's in the cup?
  let spout = null;                // where the keyboard's spout is

  // --- Today's pour ---

  const today = turnOf(POURS, TODAY);
  const goal = new Goal(today);
  goal.cup.draw(document.getElementById('target'));
  document.getElementById('today-name').textContent = today.name;
  let best = notebook.get('bestOn') === TODAY ? Number(notebook.get('best')) || 0 : 0;
  if (stamps.hasToday) says.textContent = `You have today’s stamp. Your best match is ${best}%.`;

  function judge() {
    if (!mine || !cup.shapes.length) return;
    const score = goal.score(cup);
    const record = score > best;
    if (record) { best = score; notebook.set('best', best); notebook.set('bestOn', TODAY); }
    const stamped = score >= GOOD && stamps.add();
    says.textContent = stamped ? `${score}% match. That’s today’s stamp!`
      : cup.poured > FULL ? `${score}% match, and the cup is full. Undo, or start a fresh one.`
      : record && stamps.hasToday ? `${score}% match, your best today.`
      : stamps.hasToday ? `${score}% match. Your best today is ${best}%.`
      : `${score}% match. ${GOOD}% earns today’s stamp.`;
  }

  // --- Cups poured for you ---

  function make(name) {
    cup.empty(); past = []; mine = false; undo.disabled = true;
    queue = name === 'fresh' ? [] : name === 'today' ? cup.moves(today.recipe, today.turn) : cup.moves(RECIPES[name]);
    if (calm.matches) { cup.finish(queue); queue = []; }
    draw(); start();
  }

  document.querySelector('.hero').addEventListener('click', e => {
    const button = e.target.closest('[data-pattern]');
    if (!button) return;
    const name = button.dataset.pattern;
    make(name);
    says.textContent = name === 'fresh' ? 'A fresh cup. Press to pour milk, and drag to pull it through.'
      : name === 'today' ? `That’s how to pour ${today.name}. Press on the coffee to try it yourself.`
      : `One ${button.textContent.trim().toLowerCase()}. Press on the coffee to pour your own.`;
  });

  // --- Drawing ---

  function resize() {
    if (!canvas.clientWidth) return;
    canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2));
    draw();
  }

  function draw() {
    cup.draw(canvas);
    if (!spout || document.activeElement !== canvas) return;
    const ctx = canvas.getContext('2d');
    for (const [width, colour] of [[0.05, '#FFFDF8'], [0.022, '#23368A']]) {
      ctx.lineWidth = width; ctx.strokeStyle = colour;
      ctx.beginPath(); ctx.arc(spout.x, spout.y, 0.07, 0, 7); ctx.stroke();
    }
  }

  let running = false, before = 0;
  function start() {
    if (running || !queue.length) return;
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

  // --- Your own hand, with a mouse, a finger or the keyboard ---

  // Your first touch on a cup that was poured for you starts a fresh one.
  function takeOver() {
    queue = [];
    if (!mine) { cup.empty(); past = []; mine = true; }
    past.push(cup.copy());
    if (past.length > 25) past.shift();
    undo.disabled = false;
  }

  function beginPour(me, x, y) {
    if (mine && cup.poured > FULL) { says.textContent = 'That’s a full cup. Undo, or start a fresh one.'; return; }
    takeOver();
    const go = cup.pour(x, y, 0.42, 0.14);
    let time = 0;
    queue.push(dt => {
      time += dt;
      const finished = go(dt * 0.8) || cup.poured > FULL || (time > 0.13 && me.up);
      if (finished) judge();
      return finished;
    });
    start();
  }

  let hand = null;
  const spot = e => {
    const b = canvas.getBoundingClientRect();
    return { x: (e.clientX - b.left) / b.width * 2 - 1, y: (e.clientY - b.top) / b.height * 2 - 1 };
  };
  canvas.addEventListener('pointerdown', e => {
    if (e.button) return;
    const p = spot(e);
    if (Math.hypot(p.x, p.y) > 0.99) return;
    spout = null;
    const me = hand = { ...p, up: false, pulling: false };
    canvas.setPointerCapture(e.pointerId);
    // Wait a moment, in case this is the start of a drag or a scroll.
    me.timer = setTimeout(() => { me.timer = 0; beginPour(me, me.x, me.y); }, 110);
  });
  canvas.addEventListener('pointermove', e => {
    if (!hand || hand.up) return;
    const p = spot(e), far = Math.hypot(p.x - hand.x, p.y - hand.y);
    if (!hand.pulling) {
      // A finger has to move further than a mouse, so that scrolling past doesn't smear the milk.
      if (far < (e.pointerType === 'mouse' ? 0.035 : 0.15)) return;
      if (hand.timer) { clearTimeout(hand.timer); if (mine) takeOver(); } else queue = [];
      hand.pulling = true;
    }
    cup.pullBetween(hand.x, hand.y, p.x, p.y, 0.085, 0.8);
    hand.x = p.x; hand.y = p.y;
    if (!running) draw();
  });
  const lift = e => {
    if (!hand || hand.up) return;
    if (e.type === 'pointercancel') clearTimeout(hand.timer);
    hand.up = true;
    if (hand.pulling) judge();
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);

  // Arrow keys move the spout, holding Space pours, and Shift with an arrow pulls.
  const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  let keyPour = null, keyPull = false;
  canvas.addEventListener('focus', () => { if (canvas.matches(':focus-visible')) { spout ||= { x: 0, y: 0 }; draw(); } });
  canvas.addEventListener('blur', () => { if (keyPour) keyPour.up = true; keyPour = null; draw(); });
  canvas.addEventListener('keydown', e => {
    const step = ARROWS[e.key];
    if (step) {
      e.preventDefault();
      spout ||= { x: 0, y: 0 };
      const x = spout.x + step[0] * 0.06, y = spout.y + step[1] * 0.06;
      if (Math.hypot(x, y) > 0.97) return;
      if (e.shiftKey && mine) {
        if (!keyPull) { takeOver(); keyPull = true; }
        cup.pullBetween(spout.x, spout.y, x, y, 0.085, 0.8);
      }
      spout = { x, y };
      if (!running) draw();
    } else if (e.key === ' ') {
      e.preventDefault();
      if (e.repeat || keyPour) return;
      spout ||= { x: 0, y: 0 };
      keyPour = { up: false };
      beginPour(keyPour, spout.x, spout.y);
    }
  });
  canvas.addEventListener('keyup', e => {
    if (e.key === ' ' && keyPour) { keyPour.up = true; keyPour = null; }
    if (e.key === 'Shift' && keyPull) { keyPull = false; judge(); }
  });

  undo.addEventListener('click', () => {
    if (!past.length) return;
    queue = [];
    cup.put(past.pop());
    undo.disabled = !past.length;
    draw();
    if (cup.shapes.length) judge(); else says.textContent = 'Back to plain coffee.';
    if (undo.disabled) document.getElementById('fresh').focus();
  });

  // --- A picture to keep or send ---

  document.getElementById('save').addEventListener('click', async () => {
    const n = 1080, c = Object.assign(document.createElement('canvas'), { width: n, height: n }), ctx = c.getContext('2d');
    ctx.fillStyle = '#FDE8EC'; ctx.fillRect(0, 0, n, n);
    ctx.fillStyle = 'rgba(243,150,170,.3)';
    for (let i = 0; i < n; i += 180) { ctx.fillRect(i, 0, 90, n); ctx.fillRect(0, i, n, 90); }
    const drawing = document.querySelector('.cup svg').cloneNode(true);
    drawing.setAttribute('width', 900); drawing.setAttribute('height', 900);
    const saucer = new Image();
    saucer.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(drawing));
    await saucer.decode();
    ctx.drawImage(saucer, 90, 24, 900, 900);
    ctx.drawImage(canvas, 90 + 900 * 0.2096, 24 + 900 * 0.2096, 900 * 0.5808, 900 * 0.5808);
    ctx.fillStyle = '#23368A';
    ctx.font = "96px Modak"; ctx.fillText('Kohra', 60, 1036);
    ctx.font = "700 34px 'Anek Latin'"; ctx.textAlign = 'right';
    ctx.fillText(mine && cup.shapes.length ? `Poured by hand. Today’s pour: ${goal.score(cup)}%` : 'Coffee for cold hands', 1020, 1026);

    const blob = await new Promise(done => c.toBlob(done, 'image/png'));
    const file = new File([blob], 'my-kohra-cup.png', { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: `I poured this at Kohra. Try today’s: ${SITE}` }); } catch { /* they changed their mind */ }
      return;
    }
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    says.textContent = 'Saved to your downloads as my-kohra-cup.png.';
  });

  new ResizeObserver(resize).observe(canvas);
  resize();
  make('tulip');
});
