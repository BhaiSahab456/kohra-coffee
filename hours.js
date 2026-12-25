// Opening hours, and the line on the window sill that says whether we're open.
// Change the numbers here and the page follows. Times are minutes after midnight.

const HOURS = {
  opens: 7 * 60 + 30,  // 7:30 am
  closes: 20 * 60,     // 8 pm
  closedOn: 3,         // 0 is Sunday, so 3 is Wednesday
  timeZone: 'Asia/Kolkata',
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// The day of the week and the time at the shop, wherever the visitor is.
function shopClock(date) {
  const parts = {};
  new Intl.DateTimeFormat('en-US', {
    timeZone: HOURS.timeZone, weekday: 'long', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(date).forEach(p => { parts[p.type] = p.value; });
  return { day: DAY_NAMES.indexOf(parts.weekday), minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

function sayTime(minutes) {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
}

function shopStatus(date) {
  const { day, minutes } = shopClock(date);
  const opens = sayTime(HOURS.opens);

  if (day !== HOURS.closedOn) {
    if (minutes < HOURS.opens) return { open: false, minutes, text: `Closed. Opens today at ${opens}` };
    if (minutes < HOURS.closes) return { open: true, minutes, text: `Open now, until ${sayTime(HOURS.closes)}` };
  }
  const tomorrow = (day + 1) % 7;
  if (tomorrow === HOURS.closedOn) {
    return { open: false, minutes, text: `Closed. Opens ${DAY_NAMES[(day + 2) % 7]} at ${opens}` };
  }
  return { open: false, minutes, text: `Closed. Opens tomorrow at ${opens}` };
}

// Which day it is at the shop, counted from the day the site opened (25 December 2026 is day 1).
function shopDay(date) {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: HOURS.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  return Math.round((Date.parse(ymd) - Date.parse('2026-12-24')) / 864e5);
}
