# Kohra Coffee

A made-up coffee shop in the hills, seen from above. Kohra is Hindi for fog.
**[Open the shop](https://bhaisahab456.github.io/kohra-coffee/)**

HTML, CSS and JavaScript. No frameworks, no build step, no tracking.

[![A cup of latte art on a pink checked tablecloth](preview.jpg)](https://bhaisahab456.github.io/kohra-coffee/)

## What you can do in it

- **Pour your own latte art.** Press to pour, drag to pull the milk through. You can undo, start a fresh cup or save a
  picture of it.
- **Copy today's pour.** A 55% match earns a stamp, and stamps unlock new patterns. Missing a day never takes one away.
- **Fill a tray.** It adds up the bill, works out what to say at the counter, and can be sent to a friend as a link.
- **Visit at different times.** Fog comes up at four, the lamps go on at six, and the cake changes every day.
- **Pet Moti.** She has the cushion.

## Run it

Double-click `index.html`.

To try the offline copy as well, serve the folder and open http://127.0.0.1:8000. It is switched off on `localhost`,
so that changes show up straight away while you work.

```sh
python -m http.server 8000
```

## How it works

- **The latte art** uses the maths of paper marbling. Each pour is an outline made of points, and a new pour pushes
  every point already in the cup outwards, by just enough to make room. Nothing is painted over, so the layers stay
  crisp however long you pour.
- **The match score** compares your cup with today's pattern on a 72 by 72 grid.
- **The time** is the shop's own, in India, wherever you are. A teaspoon on a plate works as a 24-hour clock with noon
  at the top.
- **It opens without internet** after the first visit, from a copy kept on the device.
- **The keyboard works too:** arrow keys move the milk jug, Space pours, and Shift with an arrow pulls the milk through.

| File | What it does |
|---|---|
| `index.html`, `style.css` | the page and how it looks |
| `latte.js` | the cup, the pouring and the match score |
| `shop.js` | the clock, the lamps, the tray, the stamp card and the cat |
| `days.js`, `hours.js` | what changes each day, and the opening hours |
| `sw.js` | the offline copy |

## Size and speed

A first visit is about 90 KB. On an emulated slow phone (1.6 Mbit/s, 150 ms delay, processor slowed 4 times) the words
appear in about 0.9 seconds and everything has loaded in about 1.

## Limits to know about

- The shop, its address and its prices are invented.
- Your stamps and tray are kept in your browser only. Clearing its data loses them.

## How it was made

I set the goals, asked for a full rebuild of the first version and decided what shipped. The code was written with
[Claude Code](https://claude.com/claude-code).

The lettering is [Modak](https://fonts.google.com/specimen/Modak) and
[Anek Latin](https://fonts.google.com/specimen/Anek+Latin), both under the [Open Font License](fonts/LICENSE.txt).
