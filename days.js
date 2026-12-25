// ---------- What changes from day to day, and what the shop remembers ----------
// Nothing here needs updating by hand. Each list goes round and round, one step a day.

const SITE = document.querySelector('link[rel=canonical]').href;
const TODAY = shopDay(new Date());

// Let the page appear first, then do the heavier work a moment later.
const afterPaint = work => requestAnimationFrame(() => setTimeout(work));

const turnOf = (list, day) => list[((day - 1) % list.length + list.length) % list.length];

const BAKES = ['Plum cake', 'Walnut brownie', 'Lemon drizzle cake', 'Banana bread', 'Apple crumble',
  'Orange and almond cake', 'Carrot cake', 'Gingerbread', 'Coconut macaroon'];

const MOTI = [
  'The cushion is taken. This is Moti.',
  'Moti has had a long morning of doing nothing.',
  'Moti is pretending not to see you.',
  'It rained, so Moti hasn’t moved since breakfast.',
  'Moti knocked over a chess piece and regrets nothing.',
  'Moti has found the warm side of the cushion.',
  'Moti is dreaming about the cinnamon buns.',
  'Moti sat on someone’s book. They’re reading a different one now.',
];

// The shop's memory. It lives in this browser only and is never sent anywhere.
const notebook = (() => {
  let page = {};
  try { page = JSON.parse(localStorage.getItem('kohra')) || {}; } catch { /* first visit, or storage is off */ }
  return {
    get: name => page[name],
    set(name, value) {
      page[name] = value;
      try { localStorage.setItem('kohra', JSON.stringify(page)); } catch { /* fine, we just won't remember */ }
    },
  };
})();

// One stamp a day. Missing a day never takes anything away.
const stamps = {
  get total() { return Math.max(0, Math.floor(Number(notebook.get('stamps')) || 0)); },
  get hasToday() { return notebook.get('stampedOn') === TODAY; },
  add() {
    if (this.hasToday) return false;
    notebook.set('stamps', this.total + 1);
    notebook.set('stampedOn', TODAY);
    document.dispatchEvent(new Event('stamped'));
    return true;
  },
};
