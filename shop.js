// ---------- Open or closed, and the teaspoon clock ----------

function showTime() {
  const now = shopStatus(new Date());
  const status = document.getElementById('status');
  if (status.textContent !== now.text) status.textContent = now.text;
  status.classList.toggle('open', now.open);

  // The plate is a 24-hour clock with noon at the top, so an hour is 15 degrees.
  document.getElementById('spoon').setAttribute('transform', `rotate(${(now.minutes / 60 - 12) * 15})`);

  const moments = [...document.querySelectorAll('#day li')];
  const current = now.open ? moments.filter(li => Number(li.dataset.from) <= now.minutes).pop() : null;
  for (const li of moments) {
    if (li === current) li.setAttribute('aria-current', 'time'); else li.removeAttribute('aria-current');
  }
}
showTime();
setInterval(showTime, 30000);


// ---------- The tray ----------

(function trayOfThings() {
  const SVG = 'http://www.w3.org/2000/svg';
  const MOST = 9;                  // of any one thing
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const things = document.getElementById('tray-things');
  const say = document.getElementById('say');
  const total = document.getElementById('total');
  const empty = document.getElementById('empty');
  const bar = document.getElementById('tray-bar');
  const nothing = say.textContent;
  const placed = [];               // items in the order they were added
  const rupees = n => '₹' + n.toLocaleString('en-IN');

  const items = [...document.querySelectorAll('.lists li')].map(li => {
    const item = { ...li.dataset, price: Number(li.dataset.price), count: 0, name: li.querySelector('h4').textContent };

    const art = document.createElementNS(SVG, 'svg');
    art.setAttribute('viewBox', '0 0 100 100');
    art.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(SVG, 'use');
    use.setAttribute('href', '#' + item.art);
    art.append(use);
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
    if (by > 0) { if (item.count >= MOST) return; placed.push(item); }
    else placed.splice(placed.lastIndexOf(item), 1);
    item.count += by;
    show(by > 0);
  }

  function sentence() {
    const parts = items.filter(i => i.count).map(i => `${WORDS[i.count]} ${i.count === 1 ? i.one : i.many}`);
    const last = parts.pop();
    const all = parts.length ? `${parts.join(', ')} and ${last}` : last;
    return `“${all[0].toUpperCase()}${all.slice(1)}, please.”`;
  }

  function show(added) {
    const sum = items.reduce((n, i) => n + i.count * i.price, 0);
    for (const i of items) {
      const hadFocus = document.activeElement === i.less;
      i.less.hidden = i.shown.hidden = !i.count;
      i.shown.textContent = i.count;
      i.more.disabled = i.count >= MOST;
      if (hadFocus && !i.count) i.more.focus();
    }
    total.hidden = empty.hidden = bar.hidden = !placed.length;
    say.textContent = placed.length ? sentence() : nothing;
    say.classList.toggle('spoken', placed.length > 0);
    total.textContent = rupees(sum);
    bar.textContent = `Your tray: ${placed.length} ${placed.length === 1 ? 'thing' : 'things'}, ${rupees(sum)}`;
    setTray(added);
  }

  // Twelve places on the tray. When it's full, things get a bit smaller and closer.
  function setTray(added) {
    things.replaceChildren();
    const many = placed.length > 6;
    const cols = many ? 4 : 3, rows = many ? 3 : 2, wide = many ? 84 : 112;
    placed.slice(-cols * rows).forEach((item, n, all) => {
      const col = n % cols, row = Math.floor(n / cols);
      const x = 198 + (col - (cols - 1) / 2) * (many ? 84 : 112) + Math.sin(n * 5.1) * 4;
      const y = 146 + (row - (rows - 1) / 2) * (many ? 78 : 112) + Math.cos(n * 3.7) * 4;
      const g = document.createElementNS(SVG, 'g');
      g.setAttribute('transform', `translate(${x - wide / 2} ${y - wide / 2})`);
      const use = document.createElementNS(SVG, 'use');
      use.setAttribute('href', '#' + item.art);
      use.setAttribute('width', wide); use.setAttribute('height', wide);
      if (added && n === all.length - 1) use.setAttribute('class', 'landing');
      g.append(use);
      things.append(g);
    });
  }

  empty.addEventListener('click', () => {
    placed.length = 0;
    for (const i of items) i.count = 0;
    show(false);
    document.getElementById('tray').focus({ preventScroll: true });
  });
  show(false);
})();


// ---------- Moti ----------

(function pettingMoti() {
  const cat = document.getElementById('moti');
  const says = document.getElementById('moti-says');
  const asleep = says.textContent;
  let timer = 0;
  document.getElementById('pet').addEventListener('click', () => {
    cat.classList.add('purring');
    says.textContent = 'She’s purring. Carry on.';
    clearTimeout(timer);
    timer = setTimeout(() => { cat.classList.remove('purring'); says.textContent = asleep; }, 4000);
  });
})();
