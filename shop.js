// ---------- Open or closed, the teaspoon clock and the lamps ----------

const at = id => document.getElementById(id);

function showTime() {
  const now = shopStatus(new Date());
  const status = at('status');
  if (status.textContent !== now.text) status.textContent = now.text;
  status.classList.toggle('open', now.open);

  // The plate is a 24-hour clock with noon at the top, so an hour is 15 degrees.
  at('spoon').setAttribute('transform', `rotate(${(now.minutes / 60 - 12) * 15})`);

  const moments = [...document.querySelectorAll('#day li')];
  const current = now.open ? moments.filter(li => Number(li.dataset.from) <= now.minutes).pop() : null;
  for (const li of moments) {
    if (li === current) li.setAttribute('aria-current', 'time'); else li.removeAttribute('aria-current');
  }

  // Lamps go on at six and off at first light, unless you've used the switch today.
  // From four until six the fog comes up.
  const choice = notebook.get('lampsOn') === TODAY ? notebook.get('lamps') : undefined;
  const lit = choice ?? (now.minutes >= 18 * 60 || now.minutes < 6.5 * 60);
  const page = document.documentElement.classList;
  page.toggle('evening', lit);
  page.toggle('fog', !lit && now.minutes >= 16 * 60 && now.minutes < 18 * 60);
  at('lamp').setAttribute('aria-pressed', lit);
  document.querySelector('meta[name=theme-color]').content = lit ? '#43203F' : '#F9CBD4';
}
showTime();
setInterval(showTime, 30000);

at('lamp').addEventListener('click', () => {
  notebook.set('lamps', !document.documentElement.classList.contains('evening'));
  notebook.set('lampsOn', TODAY);
  showTime();
});


// ---------- The tray ----------

afterPaint(function trayOfThings() {
  const SVG = 'http://www.w3.org/2000/svg';
  const MOST = 9;                  // of any one thing
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const things = at('tray-things'), say = at('say'), total = at('total'), bar = at('tray-bar');
  const nothing = say.textContent;
  const rupees = n => '₹' + n.toLocaleString('en-IN');
  let placed = [];                 // items in the order they were added
  let guess = false;               // is everything on it something we picked?

  // Today's cake has its own name.
  const cake = turnOf(BAKES, TODAY), cakeRow = at('bake-name').closest('li');
  at('bake-name').textContent = cake;
  cakeRow.dataset.one = `slice of ${cake.toLowerCase()}`;
  cakeRow.dataset.many = `slices of ${cake.toLowerCase()}`;

  const picture = (id, box) => {
    const use = document.createElementNS(SVG, 'use');
    use.setAttribute('href', '#' + id);
    if (box) { use.setAttribute('width', box); use.setAttribute('height', box); }
    return use;
  };

  const items = [...document.querySelectorAll('.lists li')].map(li => {
    const item = { ...li.dataset, price: Number(li.dataset.price), count: 0, name: li.querySelector('h4').textContent };
    const art = document.createElementNS(SVG, 'svg');
    art.setAttribute('viewBox', '0 0 100 100');
    art.setAttribute('aria-hidden', 'true');
    art.append(picture(item.art));
    li.prepend(art);

    const price = document.createElement('p');
    price.className = 'price';
    price.textContent = rupees(item.price);

    const picker = document.createElement('div');
    picker.className = 'picker';
    item.less = button('−', `Take one ${item.one} off the tray`, () => change(item, -1));
    item.shown = document.createElement('span');
    item.more = button('+', `Add ${item.name} to the tray`, () => change(item, 1));
    picker.append(item.less, item.shown, item.more);
    li.append(price, picker);
    return item;
  });

  function button(text, label, onClick) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', onClick);
    return b;
  }

  function change(item, by) {
    guess = false;
    if (by > 0) { if (item.count >= MOST) return; placed.push(item); }
    else placed.splice(placed.lastIndexOf(item), 1);
    show(by > 0);
  }

  const order = () => {
    const parts = items.filter(i => i.count).map(i => `${WORDS[i.count]} ${i.count === 1 ? i.one : i.many}`);
    const last = parts.pop();
    const all = parts.length ? `${parts.join(', ')} and ${last}` : last;
    return `“${all[0].toUpperCase()}${all.slice(1)}, please.”`;
  };

  function show(added) {
    for (const i of items) i.count = placed.filter(p => p === i).length;
    const sum = placed.reduce((n, i) => n + i.price, 0), some = placed.length > 0;
    for (const i of items) {
      const hadFocus = document.activeElement === i.less;
      i.less.hidden = i.shown.hidden = !i.count;
      i.shown.textContent = i.count;
      i.more.disabled = i.count >= MOST;
      if (hadFocus && !i.count) i.more.focus();
    }
    total.hidden = at('empty').hidden = at('send').hidden = bar.hidden = !some;
    at('another').hidden = !guess;
    at('send').textContent = 'Send to a friend';
    say.textContent = some ? order() : nothing;
    say.classList.toggle('spoken', some);
    if (added || !some) at('tray-title').textContent = 'Your tray';
    total.textContent = rupees(sum);
    bar.textContent = `Your tray: ${placed.length} ${placed.length === 1 ? 'thing' : 'things'}, ${rupees(sum)}`;
    setTray(added);
    notebook.set('tray', placed.map(i => i.art));
    notebook.set('trayOn', TODAY);
  }

  // Six places on the tray, or twelve smaller ones when it gets busy.
  function setTray(added) {
    things.replaceChildren();
    const many = placed.length > 6, cols = many ? 4 : 3, rows = many ? 3 : 2, wide = many ? 84 : 112;
    placed.slice(-cols * rows).forEach((item, n, all) => {
      const col = n % cols, row = Math.floor(n / cols);
      const x = 198 + (col - (cols - 1) / 2) * wide + Math.sin(n * 5.1) * 4;
      const y = 146 + (row - (rows - 1) / 2) * (many ? 78 : 112) + Math.cos(n * 3.7) * 4;
      const g = document.createElementNS(SVG, 'g');
      g.setAttribute('transform', `translate(${x - wide / 2} ${y - wide / 2})`);
      const use = picture(item.art, wide);
      if (added && n === all.length - 1) use.setAttribute('class', 'landing');
      g.append(use);
      things.append(g);
    });
  }

  at('empty').addEventListener('click', () => { placed = []; guess = false; show(false); at('tray').focus({ preventScroll: true }); });

  // Something to drink and something to eat that suit the time of day.
  function surprise() {
    const now = shopClock(new Date()).minutes;
    const [drinks, food] = now < 11 * 60 ? [['filter', 'cappuccino', 'chai'], ['cinnamon', 'bun']]
      : now < 15 * 60 ? [['chai', 'espresso', 'latte'], ['soup', 'rajma']]
      : [['chocolate', 'latte', 'cappuccino'], ['bake', 'bake', 'bun']];
    const before = guess ? order() : '';
    if (guess || !placed.length) { placed = []; guess = true; }
    const kept = placed;
    // Roll again if it comes out the same as last time.
    for (let tries = 0; tries < 12; tries++) {
      placed = [...kept, ...[drinks, food].map(list => {
        const art = list[Math.floor(Math.random() * list.length)];
        return items.find(i => i.art === art);
      })].filter((item, n, all) => all.slice(0, n).filter(i => i === item).length < MOST);
      show(true);
      if (order() !== before) break;
    }
    const tray = at('tray'), box = tray.getBoundingClientRect();
    if (box.top < 0 || box.top > innerHeight * 0.6) tray.scrollIntoView({ block: 'center' });
  }
  at('surprise').addEventListener('click', surprise);
  at('another').addEventListener('click', surprise);

  // The link carries only what's on the tray, for example #tray=latte.1,bun.2
  at('send').addEventListener('click', async () => {
    const url = `${SITE}#tray=${items.filter(i => i.count).map(i => `${i.art}.${i.count}`).join(',')}`;
    const text = `I’ve set you a tray at Kohra: ${order()}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text} ${url}`);
      at('send').textContent = 'Copied. Now paste it';
    } catch (e) {
      if (e.name !== 'AbortError') window.prompt('Copy this and send it to a friend:', `${text} ${url}`);
    }
  });

  // On the way in: a tray from a friend, or the one you left here last time.
  const byArt = art => items.find(i => i.art === art);
  function trayFromLink() {
    const list = location.hash.match(/^#tray=([a-z0-9.,]+)$/)?.[1];
    if (!list) return false;
    const sent = [];
    for (const part of list.split(',').slice(0, items.length)) {
      const [art, count] = part.split('.'), item = byArt(art);
      if (item && !sent.includes(item)) for (let n = Math.min(MOST, Math.max(0, parseInt(count, 10) || 0)); n > 0; n--) sent.push(item);
    }
    if (!sent.length) return false;
    placed = sent;
    show(false);
    at('tray-title').textContent = 'A friend set this tray for you';
    history.replaceState(null, '', location.pathname + location.search);
    at('tray').scrollIntoView({ block: 'center' });
    return true;
  }
  addEventListener('hashchange', trayFromLink);
  if (!trayFromLink()) {
    const kept = Array.isArray(notebook.get('tray')) ? notebook.get('tray') : [];
    const sameDay = notebook.get('trayOn') === TODAY;
    // Yesterday's cake is gone, so it comes off the tray.
    placed = kept.slice(0, 60).map(byArt).filter(i => i && (sameDay || i.art !== 'bake'));
    if (placed.length && !sameDay) at('tray-title').textContent = 'Your tray from last time';
    show(false);
  }
});


// ---------- The stamp card ----------

afterPaint(function stampCard() {
  const list = at('stamps');
  function show(e) {
    const total = stamps.total, full = Math.floor(total / 10), onCard = total && total % 10 === 0 ? 10 : total % 10;
    list.replaceChildren(...Array.from({ length: 10 }, (_, i) => {
      const li = document.createElement('li');
      if (i < onCard) li.className = 'stamped';
      if (e && i === onCard - 1) li.classList.add('new');
      li.style.setProperty('--tilt', `${(i * 47) % 40 - 20}deg`);
      if (i < onCard) li.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 21C-3 11 2 1 12 7 22 1 27 11 12 21z"/></svg>';
      return li;
    }));
    list.setAttribute('aria-label', `Stamp card: ${onCard} of 10 stamps.`);
    if (total) {
      at('card-says').textContent = stamps.hasToday
        ? `That’s ${total} ${total === 1 ? 'stamp' : 'stamps'}. The next one is waiting tomorrow.`
        : `You have ${total} ${total === 1 ? 'stamp' : 'stamps'}. Today’s pour earns the next one.`;
    }
    for (const b of document.querySelectorAll('[data-stamps]')) b.hidden = total < Number(b.dataset.stamps);
    if (full) for (const rim of document.querySelectorAll('.rim')) rim.setAttribute('stroke', '#D39A35');
  }
  document.addEventListener('stamped', show);
  show();
  at('next-pour').textContent = turnOf(POURS, TODAY + 1).name;
  at('next-bake').textContent = turnOf(BAKES, TODAY + 1);
});


// ---------- Moti ----------

afterPaint(function pettingMoti() {
  const cat = at('moti'), says = at('moti-says');
  const mood = says.textContent = turnOf(MOTI, TODAY);
  let timer = 0;
  at('pet').addEventListener('click', () => {
    const pets = (Number(notebook.get('pets')) || 0) + 1;
    notebook.set('pets', pets);
    cat.classList.add('purring');
    says.textContent = pets === 1 ? 'She’s purring. Carry on.' : `She’s purring. That’s ${pets} pets from you so far.`;
    clearTimeout(timer);
    timer = setTimeout(() => { cat.classList.remove('purring'); says.textContent = mood; }, 4000);
  });
});


// ---------- Keeping the shop on this device ----------

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && location.hostname !== 'localhost') {
  addEventListener('load', () => setTimeout(() => {
    navigator.serviceWorker.controller?.postMessage('restock');
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }, 1000));
}
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  at('install').hidden = false;
  at('install').onclick = async () => { await e.prompt(); at('install').hidden = true; };
});
