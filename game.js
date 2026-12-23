(() => {
'use strict';
const T = 16, W = 9, H = 11;
const $ = id => document.getElementById(id);
const cv = $('game'), cx = cv.getContext('2d');
const CODE = [...atob(window.FABI_CFG)].reverse();
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/* ---------- Speichern ---------- */
const KEY = 'fabi-geschenk';
const load = () => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } };
const save = n => { try { localStorage.setItem(KEY, n); } catch { /* privat */ } };

/* ---------- Ton ---------- */
let ac = null, muted = false;
function audio() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state !== 'running') ac.resume();
  } catch { /* ohne Ton */ }
}
function beep(f, d = .08, type = 'square', vol = .04, at = 0, to = f) {
  if (!ac || muted) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02);
}
const tune = (ns, step = .09) => ns.forEach((n, i) => n && beep(n, step * 1.6, 'square', .045, i * step));
const sfx = {
  step: () => beep(150, .03, 'triangle', .05), push: () => beep(90, .12, 'sawtooth', .04),
  bump: () => beep(110, .05, 'square', .025), hit: () => beep(300, .3, 'sawtooth', .06, 0, 50),
  pick: () => tune([523, 784], .06), digit: () => tune([523, 659, 784, 1047, 0, 1047]),
  good: () => tune([659, 880], .08), bad: () => tune([220, 165], .13),
  win: () => tune([523, 523, 523, 659, 784, 0, 659, 784, 1047, 1319], .12)
};
const TONES = [659, 330, 440, 554];

/* ---------- Pixel-Figuren ---------- */
const PAL = { H: '#e6c36a', h: '#cfa64c', s: '#f0c394', S: '#f3c9a0', G: '#4b4f66', W: '#dff3f7', E: '#1b2440', M: '#b5654d',
  B: '#3a7ca5', b: '#2b5f80', P: '#39405a', K: '#1c1f2b', Z: '#f6ead7' };
const HEAD = ['....hHHHHHh...', '...HHssHssHH..', '...hSSSSSSSh..', '...SSSSSSSSS..'];
const front = g => [...HEAD,
  ...(g ? ['...SGGSSSGGS..', '...GWWGGGWWG..', '...SGGSSSGGS..'] : ['...SSSSSSSSS..', '...SSESSSESS..', '...SSSSSSSSS..']),
  '...SSSSMMSSS..', '....SSSSSSS...', '..BBBBZBZBBBB.', '..BbBBBBBBBbB.', '..SbBBBBBBBbS.', '...PPPPPPPPP..'];
const back = ['....hHHHHHh...', '...HHhHsHhHH..', '...HHHsssHHH..', '...HHHHHHHHH..', '...HHHHHHHHH..', '...hHHHHHHHh..', '...ShHHHHHhS..',
  '....SSSSSSS...', '....SSSSSSS...', '..BBBBbbbBBBB.', '..BbBBBBBBBbB.', '..SbBBBBBBBbS.', '...PPPPPPPPP..'];
const side = g => ['....hHHHHHh...', '...HHHHsHssH..', '...HHHhSSSSS..', '...HHhSSSSSS..',
  ...(g ? ['...HhSSSSGGS..', '...hSGGGGWWG..', '...SSSSSSGGS..'] : ['...HhSSSSSSS..', '...hSSSSSSES..', '...SSSSSSSSS..']),
  '...SSSSSSSMM..', '....SSSSSSS...', '...BBBBBBBBB..', '...BBBbbBBBB..', '...BBBbSBBBB..', '...PPPPPPPPP..'];
const SPR = [front(false), front(true), back, side(false), side(true)];
function art(c, rows, x, y, flip) {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (PAL[r[i]]) { c.fillStyle = PAL[r[i]]; c.fillRect(x + (flip ? 13 - i : i), y + j, 1, 1); } });
}
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
function drawFabi(c, x, y, dir, walk, glasses) {
  box(c, 'rgba(0,0,0,.25)', x + 3, y + 14, 10, 2);
  const s = dir === 'up' ? SPR[2] : dir === 'down' ? SPR[+glasses] : SPR[3 + +glasses];
  const a = walk > 0 ? 1 : 0, b = walk < 0 ? 1 : 0, bob = a || b ? 1 : 0;
  box(c, PAL.P, x + 4, y + 11, 4, 3 - a); box(c, PAL.K, x + 4, y + 13 - a, 4, 2);
  box(c, PAL.P, x + 9, y + 11, 4, 3 - b); box(c, PAL.K, x + 9, y + 13 - b, 4, 2);
  art(c, s, x + 1, y - 2 - bob, dir === 'left');
}
function drawClawd(c, x, y, t = 0, hat = true) {
  const O = '#d97757', step = Math.floor(t * 6) % 2, blink = t % 3.4 > 3.25;
  box(c, 'rgba(0,0,0,.25)', x + 3, y + 14, 10, 1);
  box(c, O, x + 3, y + 5, 10, 7); box(c, O, x + 1, y + 8, 14, 2);
  [3, 5, 10, 12].forEach((k, i) => box(c, O, x + k, y + 12, 1, 2 + ((i + step) % 2 ? 0 : 1)));
  if (blink) { box(c, '#1b1210', x + 5, y + 8, 1, 1); box(c, '#1b1210', x + 10, y + 8, 1, 1); }
  else { box(c, '#1b1210', x + 5, y + 7, 1, 2); box(c, '#1b1210', x + 10, y + 7, 1, 2); }
  if (hat) { box(c, '#f6ead7', x + 4, y + 4, 8, 1); box(c, '#c8342f', x + 5, y + 2, 6, 2); box(c, '#c8342f', x + 7, y + 1, 5, 1); box(c, '#f6ead7', x + 12, y + 1, 2, 2); }
}
function drawBug(c, x, y, t, hurt) {
  const G = hurt ? '#fff' : '#7d4fc4', D = hurt ? '#ddd' : '#54318c', w = Math.floor(t * 8) % 2;
  for (let i = 0; i < 3; i++) { box(c, D, x + 1 + (w ^ i % 2), y + 12 + i * 6, 6, 2); box(c, D, x + 41 - (w ^ i % 2), y + 12 + i * 6, 6, 2); }
  box(c, G, x + 7, y + 8, 34, 20); box(c, G, x + 11, y + 5, 26, 26); box(c, D, x + 23, y + 22, 2, 9);
  box(c, '#ffd94f', x + 13, y + 12, 8, 7); box(c, '#ffd94f', x + 27, y + 12, 8, 7);
  const e = Math.round(Math.sin(t * 2) * 2);
  box(c, '#1b1210', x + 16 + e, y + 14, 3, 4); box(c, '#1b1210', x + 30 + e, y + 14, 3, 4);
  box(c, D, x + 12, y + 10, 9, 2); box(c, D, x + 27, y + 10, 9, 2);
  box(c, '#1b1210', x + 18, y + 23, 12, 3); box(c, '#fff', x + 19, y + 23, 2, 2); box(c, '#fff', x + 27, y + 23, 2, 2);
  box(c, '#f6ead7', x + 11, y + 4, 26, 3); box(c, '#2e8b57', x + 14, y - 1, 20, 5); box(c, '#2e8b57', x + 20, y - 5, 14, 4); box(c, '#f6ead7', x + 33, y - 6, 5, 5);
}
function drawGift(c, x, y, open) {
  box(c, 'rgba(0,0,0,.25)', x, y + 14, 16, 2);
  box(c, '#c8342f', x + 1, y + 5, 14, 10); box(c, '#f2c14e', x + 7, y + 5, 2, 10);
  const l = open ? -6 : 0;
  box(c, '#e04a40', x, y + 3 + l, 16, 3); box(c, '#f2c14e', x + 7, y + 3 + l, 2, 3);
  box(c, '#f2c14e', x + 4, y + 1 + l, 3, 2); box(c, '#f2c14e', x + 9, y + 1 + l, 3, 2);
  if (!open) { box(c, '#dfe6ea', x + 6, y + 7, 4, 2); box(c, '#8a979f', x + 5, y + 9, 6, 4); box(c, '#22252e', x + 7, y + 10, 2, 2); }
}
function spark(c, x, y, t, col = '#fff3b8') {
  const r = 3 + Math.round(Math.sin(t * 5) * 2); c.fillStyle = col;
  c.fillRect(x + 7 - r, y + 7, r * 2 + 2, 1); c.fillRect(x + 7, y + 7 - r, 1, r * 2 + 2);
}

/* ---------- Zustand ---------- */
let S = null, idx = 0, clock = 0, cut = true, dlg = null, trans = false, running = false, shake = 0;
let glasses = false, held = null, heldAt = 0, tap = null, bumpAt = 0, parts = [];
const P = { x: 0, y: 0, px: 0, py: 0, mv: null, dir: 'down', steps: 0, inv: 0 };
const C = { x: 0, y: 0, px: 0, py: 0, mv: null, show: false, follow: true };
const place = (e, x, y) => { e.x = e.px = x; e.y = e.py = y; e.mv = null; };
const move = (e, x, y, d = .15, hop = 0) => { e.mv = { x: e.px, y: e.py, t: 0, d, hop }; e.x = x; e.y = y; };
function tween(e, dt) {
  if (!e.mv) return false;
  const m = e.mv; m.t += dt; const k = Math.min(1, m.t / m.d);
  e.px = m.x + (e.x - m.x) * k; e.py = m.y + (e.y - m.y) * k; e.hop = m.hop * Math.sin(k * Math.PI);
  if (k >= 1) { e.mv = null; e.hop = 0; return true; }
  return false;
}
/* Wartet in Spielzeit. Nach einem Raumwechsel laufen alte Abläufe nicht weiter. */
const wait = t => new Promise(r => S.timers.push({ t, r }));
const goal = t => { $('goal').textContent = t; };
const burst = (x, y, cols, n = 14) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 1 + Math.random() * 4; parts.push({ x: x + .5, y: y + .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, t: .7, c: cols[i % cols.length] }); } };

/* ---------- Dialog ---------- */
const NAMES = { f: 'Fabi', c: "Claw'd", b: 'Wichtel-Bug' };
function say(...lines) {
  return new Promise(done => { dlg = { lines, i: -1, n: 0, done }; clearInput(); nextLine(); });
}
function nextLine() {
  if (++dlg.i >= dlg.lines.length) { const d = dlg.done; dlg = null; $('dialog').hidden = true; clearInput(); d(); return; }
  const [w, txt] = dlg.lines[dlg.i]; dlg.n = 0; dlg.txt = txt; dlg.w = w;
  $('dialog').hidden = false; $('who').textContent = NAMES[w]; $('text').textContent = ''; $('next').hidden = true;
  const f = $('face').getContext('2d'); f.clearRect(0, 0, 16, 16);
  if (w === 'f') art(f, SPR[+glasses], 1, 3); else if (w === 'c') drawClawd(f, 0, 0, 1);
  else { f.save(); f.scale(.34, .34); f.translate(-1, 10); drawBug(f, 0, 0, 0); f.restore(); }
}
function tapDialog() {
  if (!dlg) return;
  if (dlg.n < dlg.txt.length) { dlg.n = dlg.txt.length; return; }
  beep(420, .04); nextLine();
}
function tickDialog(dt) {
  if (dlg.shown === dlg.txt && dlg.n >= dlg.txt.length) return;
  const old = Math.floor(dlg.n); dlg.n = Math.min(dlg.txt.length, dlg.n + dt * 48);
  if (Math.floor(dlg.n) !== old && Math.floor(dlg.n) % 3 === 0) beep({ f: 210, c: 480, b: 95 }[dlg.w], .025, 'square', .02);
  $('text').textContent = dlg.txt.slice(0, Math.floor(dlg.n));
  if (dlg.n >= dlg.txt.length) { dlg.shown = dlg.txt; $('next').hidden = false; }
}
$('dialog').addEventListener('click', tapDialog);

/* ---------- HUD ---------- */
function slots(n) {
  [...$('slots').children].forEach((e, i) => { e.classList.toggle('on', i < n); if (i < n) e.dataset.n = CODE[i]; else delete e.dataset.n; });
  $('slots').setAttribute('aria-label', `Gefundene Ziffern: ${n} von ${CODE.length}`);
}
function hearts(n) { $('hearts').hidden = n == null; if (n != null) { $('hearts').textContent = '♥'.repeat(n) + '♡'.repeat(3 - n); $('hearts').setAttribute('aria-label', `${n} von 3 Leben`); } }

/* ---------- Raumwechsel ---------- */
async function go(i, silent) {
  trans = true; cut = true; clearInput(); $('fade').classList.add('on');
  await new Promise(r => setTimeout(r, 300));
  idx = i; S = ROOMS[i](); S.timers = []; parts = []; P.inv = 0; C.follow = true; C.show = i > 0;
  $('reset').hidden = i !== 1; hearts(i === 4 ? 3 : null); slots(i);
  if (i > 0) glasses = true;
  cv.classList.toggle('blur', !glasses);
  place(P, ...S.start); P.dir = 'up'; place(C, S.start[0] + 1, S.start[1]);
  goal(S.goal || ''); S.setup && S.setup();
  $('fade').classList.remove('on'); trans = false;
  if (!silent && S.intro) await S.intro();
  cut = false; S.begin && S.begin();
}
async function digitFound(n, ...lines) {
  cut = true; clearInput(); sfx.digit(); burst(P.x, P.y, ['#f2c14e', '#fff3b8', '#d97757'], 24);
  S.digit = null; slots(n + 1); if (n) save(n + 1); await wait(.8);
  await say(...lines);
  if (n === 0) { goal('Lauf gegen den PC'); cut = false; } else if (n === 4) finale(); else go(n + 1);
}
function drawDigit(d) {
  const y = d.y * T + Math.round(Math.sin(clock * 4) * 2);
  spark(cx, d.x * T + 1, y - 1, clock, '#fff');
  box(cx, '#a87a1d', d.x * T + 2, y + 2, 12, 12); box(cx, '#f2c14e', d.x * T + 2, y + 1, 12, 11);
  cx.fillStyle = '#2a1c05'; cx.font = 'bold 10px monospace'; cx.textAlign = 'center'; cx.fillText(d.n, d.x * T + 8, y + 10);
}

/* ================= RÄUME ================= */
const wall = (c, a, b, y0 = 0) => { box(c, a, 0, y0, 144, 32); box(c, b, 0, y0 + 29, 144, 3); };

/* 0: Fabis Zimmer */
function roomHome() {
  const solid = {}; const put = (k, ...ps) => ps.forEach(p => solid[p] = k);
  put('pc', '3,2', '4,2', '5,2'); put('shelf', '0,2', '1,2'); put('tree', '8,2', '8,3'); put('gift', '7,3');
  put('bed', '0,5', '1,5', '0,6', '1,6', '0,7', '1,7'); put('console', '0,10', '1,10');
  const flakes = [...Array(9)].map(() => ({ x: rnd(0, 28), y: rnd(0, 17), v: 3 + Math.random() * 5 }));
  let specs = { x: 7, y: 9 };
  const talk = async (...l) => { cut = true; await say(...l); cut = false; };
  return {
    start: [2, 7], goal: 'Finde deine Brille',
    async intro() {
      await wait(.4);
      await say(['f', 'Hä? Warum ist alles so … verpixelt?']);
      C.show = true; place(C, 4, 5); move(C, 3, 7, .5, 1); sfx.good(); await wait(.7);
      await say(['c', 'Das ist nicht die Grafik, Fabi. Dir fehlt deine Brille!'], ['c', "Ich bin Claw'd. Lauf mit dem Kreuz unten zum goldenen Funkeln."]);
    },
    can: (x, y) => y > 1 && !solid[[x, y]],
    async step(x, y) {
      if (specs && x === specs.x && y === specs.y) {
        cut = true; specs = null; glasses = true; cv.classList.remove('blur'); sfx.digit(); P.dir = 'down'; await wait(.9);
        await say(['f', 'Full HD! Moment, da steht ja ein Geschenk. Mit Zahlenschloss?'],
          ['c', 'Und der Code ist weg. Der Wichtel-Bug hat die fünf Ziffern in deinen PC verschleppt!'],
          ['c', 'Moment. Da vorn beim Regal blinkt was. Eine hat er auf der Flucht verloren!']);
        this.digit = { x: 2, y: 3, n: CODE[0] }; sfx.pick(); goal('Hol dir die Ziffer beim Regal'); cut = false;
      }
    },
    async bump(x, y) {
      const k = solid[[x, y]];
      if (k === 'pc') {
        if (!glasses) return talk(['f', 'Ohne Brille ist das nur ein leuchtender Fleck.']);
        if (this.digit) return talk(['c', 'Gleich! Erst die Ziffer beim Regal.']);
        cut = true; sfx.good(); burst(4, 2, ['#8fe3b0', '#fff', '#3a7ca5'], 26); await wait(.5); save(1); go(1);
      } else if (k === 'gift') talk(glasses ? ['f', 'Zu. Schütteln bringt auch nichts.'] : ['f', 'Etwas Rotes. Eckig. Verdächtig.']);
      else if (k === 'shelf') talk(['f', 'Kabel, Kabel und ein Adapter für Kabel. Wegwerfen? Niemals.']);
      else if (k === 'console') talk(['c', 'Nur eine Runde, sagst du? Erst das Geschenk!']);
      else if (k === 'bed') talk(['f', 'Schlafen kann ich nach dem nächsten Checkpoint.']);
    },
    draw(c, t, dt) {
      for (let y = 2; y < H; y++) { box(c, y % 2 ? '#8a5a3c' : '#94623f', 0, y * T, 144, T); box(c, '#74482e', 0, y * T + 15, 144, 1); box(c, '#74482e', (y * 53) % 144, y * T, 1, 15); }
      wall(c, '#2f5d62', '#1f4247');
      box(c, '#f6ead7', 101, 4, 32, 21); box(c, '#101c3a', 103, 6, 28, 17);
      flakes.forEach(f => { f.y = (f.y + f.v * dt) % 17; box(c, '#fff', 103 + f.x % 28, 6 + Math.floor(f.y), 1, 1); });
      box(c, '#f6ead7', 116, 6, 2, 17); box(c, '#f6ead7', 103, 14, 28, 1);
      box(c, '#d97757', 38, 5, 9, 15); box(c, '#f2c14e', 40, 8, 5, 5); // Poster
      for (let i = 0; i < 18; i++) { const on = Math.floor(t * 2 + i) % 3; box(c, ['#f2c14e', '#e04a40', '#8fe3b0'][(i + on) % 3], i * 8 + 3, 1 + (i % 2), 2, 2); }
      box(c, '#31555c', 40, 78, 64, 50); box(c, '#d97757', 43, 81, 58, 44); box(c, '#e8a07f', 47, 85, 50, 36); // Teppich
      box(c, '#4b2e20', 0, 12, 32, 36); [0, 1, 2].forEach(r => { box(c, '#2b1a13', 2, 14 + r * 11, 28, 9); for (let i = 0; i < 7; i++) box(c, ['#3a7ca5', '#f2c14e', '#8fe3b0', '#e04a40', '#f6ead7'][(i * 3 + r) % 5], 3 + i * 4, 16 + r * 11 + i % 3, 3, 7 - i % 3); });
      box(c, '#5b3826', 48, 35, 48, 6); box(c, '#432818', 50, 41, 3, 7); box(c, '#432818', 91, 41, 3, 7); // PC
      box(c, '#16181f', 60, 15, 26, 17); box(c, glasses ? '#1d6b57' : '#1a2b3a', 62, 17, 22, 13); box(c, '#16181f', 70, 32, 6, 3);
      if (glasses) { for (let i = 0; i < 4; i++) box(c, '#8fe3b0', 64, 19 + i * 3, 5 + ((i * 7 + Math.floor(t * 3)) % 12), 1); spark(c, 66, 38, t, '#8fe3b0'); }
      box(c, '#dfe6ea', 64, 37, 18, 2); box(c, '#16181f', 88, 18, 7, 17); box(c, ['#e04a40', '#f2c14e', '#8fe3b0'][Math.floor(t * 2) % 3], 90, 21, 3, 1);
      box(c, '#4b2e20', 0, 78, 32, 50); box(c, '#f6ead7', 3, 81, 26, 11); box(c, '#3f8f6b', 1, 92, 30, 34); box(c, '#357a5b', 1, 98, 30, 3); // Bett
      box(c, '#16181f', 3, 164, 26, 8); box(c, '#3a7ca5', 6, 167, 6, 1); box(c, '#dfe6ea', 17, 161, 9, 4); box(c, '#e04a40', 23, 162, 1, 1); // Konsole
      box(c, '#5b3826', 134, 58, 4, 6); [[128, 46, 16, 12], [130, 38, 12, 9], [132, 30, 8, 9]].forEach(b => { box(c, '#2e8b57', ...b); box(c, '#226a42', b[0], b[1] + b[3] - 2, b[2], 2); }); box(c, '#f2c14e', 134, 26, 4, 4);
      [[131, 50], [139, 53], [134, 43], [138, 37]].forEach((b, i) => box(c, Math.floor(t * 3 + i) % 2 ? '#f2c14e' : '#e04a40', ...b, 2, 2));
      drawGift(c, 7 * T, 3 * T);
      if (specs) { const x = specs.x * T, y = specs.y * T; box(c, '#22252e', x + 2, y + 6, 5, 5); box(c, '#22252e', x + 9, y + 6, 5, 5); box(c, '#22252e', x + 7, y + 7, 2, 1); box(c, '#dff3f7', x + 3, y + 7, 3, 3); box(c, '#dff3f7', x + 10, y + 7, 3, 3); box(c, '#ffd23f', x + 6, y - 6, 4, 4); spark(c, x, y - 12 + Math.sin(t * 4) * 2, t, '#ffd23f'); }
    }
  };
}

/* 1: Mainboard (Schieberätsel) */
function roomBoard() {
  const map = ['#########', '#########', '#.......#', '#.$.##..#', '#..$....#', '#.......#', '#...o.o.#', '#..##.#.#', '#.......#', '#.......#', '#########'];
  const at = (x, y) => (map[y] || '')[x] || '#', boxes = [], goals = [];
  map.forEach((r, y) => [...r].forEach((k, x) => { if (k === '$') { const b = {}; place(b, x, y); boxes.push(b); } if (k === 'o') goals.push([x, y]); }));
  const boxAt = (x, y) => boxes.find(b => b.x === x && b.y === y), onGoal = b => goals.some(g => g[0] === b.x && g[1] === b.y);
  let solved = false, warned = false;
  return {
    start: [4, 9], goal: 'RAM-Blöcke auf die Slots schieben', boxes,
    intro: () => say(['c', 'Dein Mainboard! Der Bug hat zwei RAM-Blöcke rausgerissen.'], ['c', 'Schieb sie auf die leuchtenden Slots. Ziehen geht nicht. Festgefahren? Oben auf ↺ tippen.']),
    can(x, y, dx, dy) {
      if (at(x, y) === '#') return false;
      const b = boxAt(x, y); if (!b) return true;
      if (solved || at(x + dx, y + dy) === '#' || boxAt(x + dx, y + dy)) return false;
      move(b, x + dx, y + dy, .15); sfx.push(); this.check(b); return true;
    },
    async check(b) {
      if (onGoal(b)) { sfx.good(); burst(b.x, b.y, ['#8fe3b0', '#fff'], 10); }
      if (boxes.every(onGoal)) {
        solved = true; cut = true; await wait(.5);
        await say(['c', 'Bootet wieder! Und schau, was hinter dem RAM klemmte.']);
        const spot = [[4, 9], [4, 8], [2, 8]].find(s => s[0] !== P.x || s[1] !== P.y); this.digit = { x: spot[0], y: spot[1], n: CODE[1] }; sfx.pick(); goal('Hol dir die Ziffer'); cut = false; return;
      }
      const w = (x, y) => at(x, y) === '#';
      if (!warned && !onGoal(b) && (w(b.x - 1, b.y) || w(b.x + 1, b.y)) && (w(b.x, b.y - 1) || w(b.x, b.y + 1))) {
        warned = true; cut = true; await wait(.3); await say(['c', 'Oh. In der Ecke klemmt der fest. Tipp oben auf ↺, ich sag’s keinem.']); cut = false;
      }
    },
    draw(c, t) {
      box(c, '#17553f', 0, 0, 144, 176);
      for (let i = 0; i < 9; i++) { box(c, '#1f6b4f', i * 16 + 7, 32, 1, 128); box(c, '#1f6b4f', 16, i * 16 + 39, 112, 1); }
      for (let i = 0; i < 6; i++) { const q = (t * 28 + i * 47) % 128; box(c, '#8fe3b0', (i * 16 + 23) + 0, 32 + q, 1, 4); }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === '#') {
        const X = x * T, Y = y * T, edge = x === 0 || x === 8 || y < 2 || y > 9;
        box(c, edge ? '#0e3a2b' : '#20242e', X, Y, T, T);
        if (edge) { box(c, '#c79a3b', X + 6, Y + 6, 4, 4); box(c, '#0e3a2b', X + 7, Y + 7, 2, 2); }
        else { box(c, '#343a48', X + 1, Y + 1, 14, 12); box(c, '#a9b3bd', X + 3, Y + 14, 2, 2); box(c, '#a9b3bd', X + 7, Y + 14, 2, 2); box(c, '#a9b3bd', X + 11, Y + 14, 2, 2); box(c, '#5a6275', X + 3, Y + 4, 6, 1); }
      }
      goals.forEach(([x, y]) => { const p = Math.sin(t * 4) > 0 ? '#ffd86e' : '#f2c14e'; box(c, p, x * T + 1, y * T + 1, 14, 14); box(c, '#0e3a2b', x * T + 3, y * T + 3, 10, 10); box(c, p, x * T + 6, y * T + 6, 4, 4); });
      boxes.forEach(b => { const X = Math.round(b.px * T), Y = Math.round(b.py * T), ok = onGoal(b) && !b.mv;
        box(c, 'rgba(0,0,0,.3)', X + 1, Y + 14, 14, 2); box(c, ok ? '#5fd394' : '#5b8fd6', X + 1, Y + 1, 14, 13); box(c, ok ? '#2f8f5e' : '#33599a', X + 1, Y + 11, 14, 3);
        [3, 7, 11].forEach(k => box(c, '#1b2440', X + k, Y + 4, 2, 5)); });
    }
  };
}

/* 2: Firewall */
function roomFire() {
  const lanes = [[8, 1.5, 4.5, 1], [7, -1.9, 4.5, 1], [5, 2.2, 5, 1], [4, -1.6, 5, 2], [2, 2.6, 5.5, 1], [1, -2.1, 5, 1]]
    .map(([y, v, gap, len], i) => ({ y, v, gap, len, o: i * 1.7 }));
  const safe = [10, 9, 6, 3, 0]; let last = 9, slow = 1, hits = 0;
  const each = (l, f) => { const L = l.gap * 3; for (let i = 0; i < 3; i++) f(((l.o + i * l.gap) % L + L) % L - 2.5); };
  return {
    start: [4, 10], goal: 'Durch die Firewall nach oben', digit: { x: 4, y: 0, n: CODE[2] }, ride: true, lanes, each,
    setup() { C.follow = false; },
    intro: () => say(['c', 'Die Firewall. Zuletzt gewartet: nie. Ich setz mich auf deinen Kopf, da ist es sicherer.'], ['c', 'Weich den Feuerpaketen aus. Auf den grauen Streifen kannst du durchatmen.']),
    can: () => true,
    step(x, y) { if (safe.includes(y) && y < last) { last = y; if (y) sfx.good(); } },
    update(dt) {
      lanes.forEach(l => { l.o += l.v * slow * dt; });
      if (P.inv > 0 || cut) return;
      const l = lanes.find(k => Math.abs(P.py - k.y) < .5);
      if (l) each(l, x => { if (P.inv <= 0 && P.px + .75 > x + .15 && P.px + .25 < x + l.len - .15) this.hit(); });
    },
    async hit() {
      P.inv = 1.4; hits++; slow = Math.max(.6, slow - .07); sfx.hit(); shake = .3; burst(P.px, P.py, ['#ff8a3c', '#ffd23f', '#e04a40']);
      clearInput(); place(P, P.x, last);
      if (hits === 2) { cut = true; await say(['c', 'Warte auf dem grauen Streifen auf eine Lücke. Ich hab das Feuer etwas runtergedreht.']); cut = false; }
    },
    draw(c, t) {
      for (let y = 0; y < H; y++) {
        if (safe.includes(y)) { box(c, '#59636f', 0, y * T, 144, T); box(c, '#6d7885', 0, y * T, 144, 2); for (let i = 0; i < 9; i++) box(c, '#454d58', i * 16 + 7, y * T + 7, 2, 2); }
        else { box(c, y % 2 ? '#4a1b1f' : '#54201f', 0, y * T, 144, T); for (let i = 0; i < 5; i++) box(c, '#6e2a25', ((i * 37 + y * 11) % 9) * 16, y * T + (i * 5) % 14, 12, 1); }
      }
      lanes.forEach(l => each(l, x => {
        const X = Math.round(x * T), Y = l.y * T, w = l.len * T, f = Math.floor(t * 10) % 2, back = l.v > 0 ? -1 : 1;
        for (let i = 0; i < 3; i++) box(c, ['#ffd23f', '#ff8a3c', '#e04a40'][i], back < 0 ? X - 2 - i * 3 : X + w - 1 + i * 3, Y + 4 + i + f, 3, 8 - i * 2);
        box(c, '#e04a40', X + 1, Y + 2, w - 2, 12); box(c, '#ff8a3c', X + 2, Y + 3, w - 4, 10); box(c, '#ffd23f', X + 4, Y + 5 + f, w - 8, 5);
        box(c, '#4a1b1f', X + w / 2 - 3, Y + 6, 2, 2); box(c, '#4a1b1f', X + w / 2 + 1, Y + 6, 2, 2);
      }));
    }
  };
}

/* 3: Serverraum (Merkspiel) */
function roomServer() {
  const pads = [[4, 4, '#5fd394'], [4, 8, '#5b8fd6'], [2, 6, '#e874b1'], [6, 6, '#ff7a6b']], lens = [3, 4, 5];
  let round = 0, seq = [], pos = 0, lit = -1, open = false, fails = 0;
  const make = n => { const s = []; while (s.length < n) { const k = rnd(0, 3); if (k !== s[s.length - 1]) s.push(k); } return s; };
  const flash = (i, d = .3) => { lit = i; beep(TONES[i], d, 'triangle', .12); };
  const R = {
    start: [4, 9], get seq() { return seq; }, get open() { return open; }, get pos() { return pos; },
    setup() { C.follow = false; place(C, 5, 9); },
    intro: () => say(['c', 'Der Serverraum. Passwortgeschützt! Zum Glück kenne ich den Cheatcode.'], ['c', 'Ich hüpfe die Felder vor, du läufst sie in derselben Reihenfolge nach. Drei Runden.']),
    begin() { seq = make(lens[0]); this.show(); },
    async show() {
      cut = true; open = false; pos = 0; clearInput(); goal(`Runde ${round + 1} von 3: Gut aufpassen!`);
      if (P.x !== 4 || P.y !== 6) { P.dir = 'down'; move(P, 4, 6, .35); }
      await wait(.55);
      const d = fails > 1 ? .62 : .48;
      for (const i of seq) { move(C, pads[i][0], pads[i][1], .22, .9); await wait(.22); flash(i, .3); await wait(d - .14); lit = -1; await wait(.1); }
      move(C, 7, 9, .3, 1); await wait(.3); open = true; goal(`Runde ${round + 1} von 3: Jetzt du!`); cut = false;
    },
    can: (x, y) => x > 0 && x < 8 && y > 2 && y < 10,
    async step(x, y) {
      const i = pads.findIndex(p => p[0] === x && p[1] === y); if (i < 0 || !open) return;
      flash(i, .2);
      if (i !== seq[pos]) {
        open = false; cut = true; fails++; await wait(.25); lit = -1; sfx.bad(); shake = .2; await wait(.4);
        if (fails === 1) await say(['c', 'Knapp daneben. Ich zeig’s dir nochmal.']);
        return this.show();
      }
      pos++; goal(`Runde ${round + 1} von 3: ${pos} von ${seq.length}`);
      if (pos < seq.length) { await wait(.2); if (lit === i) lit = -1; return; }
      open = false; cut = true; await wait(.3); lit = -1; sfx.good(); burst(P.x, P.y, ['#8fe3b0', '#fff']); round++; await wait(.4);
      if (round < 3) { do seq = make(lens[round]); while (seq[0] === i); return this.show(); }
      await say(['c', 'Zugriff gewährt! Das Passwort war übrigens „passwort“.']);
      this.digit = { x: 4, y: 6, n: CODE[3] }; if (P.x === 4 && P.y === 6) this.digit.y = 5;
      sfx.pick(); C.follow = true; goal('Hol dir die Ziffer'); cut = false;
    },
    draw(c, t) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) box(c, (x + y) % 2 ? '#262b45' : '#2b3150', x * T, y * T, T, T);
      box(c, '#171a2c', 0, 0, 144, 46);
      for (let i = 0; i < 9; i++) { box(c, '#0e1020', i * 16 + 1, 4, 14, 40); for (let r = 0; r < 6; r++) { box(c, '#30365a', i * 16 + 2, 6 + r * 6, 12, 4); box(c, round >= 3 || Math.sin(t * (2 + (i * 7 + r * 3) % 5) + i * r) > 0 ? '#8fe3b0' : '#e0a040', i * 16 + 3, 7 + r * 6, 2, 1); } }
      for (let y = 3; y < H; y++) { box(c, '#171a2c', 0, y * T, 14, T); box(c, '#171a2c', 130, y * T, 14, T); } box(c, '#171a2c', 0, 162, 144, 14);
      for (let i = 0; i < 3; i++) box(c, i < round ? '#5fd394' : '#30365a', 62 + i * 8, 50, 5, 3);
      pads.forEach(([x, y, col], i) => {
        const X = x * T - 2, Y = y * T - 2, on = lit === i;
        box(c, on ? '#fff' : '#0e1020', X, Y, 20, 20); c.globalAlpha = on ? 1 : .55; box(c, col, X + 1, Y + 1, 18, 18); c.globalAlpha = 1;
        c.strokeStyle = on ? '#10131f' : '#fff'; c.lineWidth = 1.6; c.beginPath(); const mx = X + 10, my = Y + 10;
        if (i === 0) { c.moveTo(mx, my - 5); c.lineTo(mx + 5, my + 4); c.lineTo(mx - 5, my + 4); c.closePath(); }
        else if (i === 1) { c.moveTo(mx - 4, my - 4); c.lineTo(mx + 4, my + 4); c.moveTo(mx + 4, my - 4); c.lineTo(mx - 4, my + 4); }
        else if (i === 2) c.rect(mx - 4, my - 4, 8, 8); else c.arc(mx, my, 4.5, 0, 7);
        c.stroke();
      });
    }
  };
  return R;
}

/* 4: Der Wichtel-Bug */
function roomBoss() {
  const NEED = 5; let hp = NEED, life = 3, on = false, next = 1, bx = 3, hurt = 0, patch = null, shot = null, dead = 0, drops = [], turn = 0;
  const spawn = () => { let x, y; do { x = rnd(0, 8); y = rnd(5, 10); } while (Math.abs(x - P.x) + Math.abs(y - P.y) < 4); patch = { x, y }; };
  return {
    start: [4, 9], goal: `Sammle ${NEED} grüne Patches`, drops, get patch() { return patch; },
    intro: () => say(['b', 'BSSSS! Die letzte Ziffer gehört MIR! Ich bin kein Bug, ich bin ein FEATURE!'], ['c', 'Das sagen sie alle. Sammel die grünen Patches ein, ich werfe sie ihm an den Kopf.'], ['c', 'Und raus aus den Spalten, die rot aufleuchten!']),
    begin() { on = true; spawn(); },
    can: (x, y) => y > 3,
    step(x, y) {
      if (patch && on && x === patch.x && y === patch.y) { patch = null; sfx.pick(); shot = { x: C.px, y: C.py, t: 0 }; }
    },
    update(dt) {
      hurt = Math.max(0, hurt - dt); if (dead) { dead += dt; return; }
      if (on) bx = 3 + Math.sin(clock * .9) * 2.6;
      if (cut) return;
      if (shot) {
        shot.t += dt * 2.6;
        if (shot.t >= 1) {
          shot = null; hp--; hurt = .35; shake = .2; sfx.hit(); burst(bx + 1, 1.5, ['#8fe3b0', '#7d4fc4', '#fff'], 18);
          if (hp <= 0) return this.win(); goal(`Noch ${hp} ${hp === 1 ? 'Patch' : 'Patches'}`); spawn();
        }
      }
      next -= dt;
      if (next <= 0) {
        const n = hp <= 2 ? 3 : 2, cols = [P.x]; while (cols.length < n) { const k = rnd(0, 8); if (!cols.includes(k)) cols.push(k); }
        if (turn++ % 3 === 2) cols[0] = rnd(0, 8);
        cols.forEach(x => drops.push({ x, w: .8, y: 3 })); beep(700, .06, 'square', .03); next = 1.15 + hp * .1;
      }
      for (let i = drops.length; i--;) {
        const d = drops[i]; if (d.w > 0) { d.w -= dt; continue; }
        d.y += dt * 9; if (d.y > 11) { drops.splice(i, 1); continue; }
        if (P.inv <= 0 && Math.abs(d.y - P.py) < .6 && Math.abs(d.x - P.px) < .6) this.hit();
      }
    },
    async hit() {
      P.inv = 1.5; hearts(--life); sfx.hit(); shake = .3; burst(P.px, P.py, ['#ff7a6b', '#fff']);
      if (life > 0) return;
      cut = true; clearInput(); drops.length = 0; shot = null; await wait(.5);
      await say(['b', 'Haha! Segmentation Fault!'], ['c', 'Quatsch. Kurz neu gestartet, volle Herzen, weiter geht’s. Deine Treffer zählen noch!']);
      life = 3; hearts(3); place(P, 4, 9); place(C, 5, 9); P.inv = 2; next = 1.2; if (hp < NEED) hp = Math.min(hp, NEED - 1); spawn(); cut = false;
    },
    async win() {
      on = false; cut = true; clearInput(); drops.length = 0; patch = null; hearts(null); goal('Besiegt!');
      await wait(.5); await say(['b', 'Na gut … wird im nächsten Update behoben.']);
      dead = .01; sfx.digit(); for (let i = 0; i < 4; i++) { burst(bx + rnd(0, 2), rnd(0, 2), ['#7d4fc4', '#ffd94f', '#fff'], 14); await wait(.18); }
      const x = P.x === 4 && P.y === 6 ? 5 : 4; this.digit = { x, y: 6, n: CODE[4] }; goal('Hol dir die letzte Ziffer'); cut = false;
    },
    draw(c, t) {
      box(c, '#1a1230', 0, 0, 144, 176);
      for (let i = 0; i < 9; i++) { box(c, i % 2 ? '#241a40' : '#2a1f4a', i * T, 64, T, 112); for (let y = 4; y < H; y++) box(c, '#1a1230', i * T, y * T, T, 1); }
      for (let i = 0; i < 12; i++) box(c, '#3d2c68', (i * 31 + 5) % 140, (i * 17 + Math.floor(t * 9)) % 60, 3, 2);
      box(c, '#7d4fc4', 0, 62, 144, 2);
      drops.forEach(d => { if (d.w > 0) { c.globalAlpha = Math.floor(d.w * 10) % 2 ? .55 : .3; box(c, '#ff4d4d', d.x * T, 64, T, 112); c.globalAlpha = 1; box(c, '#fff', d.x * T + 7, 66, 2, 6); box(c, '#fff', d.x * T + 7, 74, 2, 2); } });
      if (dead < .8) { c.globalAlpha = Math.max(0, 1 - dead * 1.3); drawBug(c, Math.round(bx * T), Math.round(14 + Math.sin(t * 3) * 3 + dead * 20), t, hurt > 0 && Math.floor(t * 20) % 2 === 0); c.globalAlpha = 1; }
      if (!dead) for (let i = 0; i < NEED; i++) box(c, i < hp ? '#ff7a6b' : '#3d2c68', 42 + i * 12, 57, 10, 3);
      drops.forEach(d => { if (d.w <= 0) { const Y = Math.round(d.y * T); for (let k = 0; k < 4; k++) box(c, ['#ff4d4d', '#ffd94f', '#7d4fc4', '#fff'][(k + Math.floor(t * 20)) % 4], d.x * T + 3 + (k % 2) * 5, Y + k * 4, 5, 4); } });
      if (patch) { const X = patch.x * T, Y = patch.y * T + Math.round(Math.sin(t * 5)); box(c, '#0f3d28', X + 2, Y + 2, 12, 12); box(c, '#5fd394', X + 3, Y + 3, 10, 10); box(c, '#fff', X + 7, Y + 5, 2, 6); box(c, '#fff', X + 5, Y + 7, 6, 2); }
      if (shot) { const k = shot.t, X = (shot.x + (bx + 1 - shot.x) * k) * T, Y = (shot.y + (1.5 - shot.y) * k) * T; box(c, '#5fd394', X + 4, Y + 4, 8, 8); box(c, '#fff', X + 7, Y + 5, 2, 6); box(c, '#fff', X + 5, Y + 7, 6, 2); }
    }
  };
}
const ROOMS = [roomHome, roomBoard, roomFire, roomServer, roomBoss];

/* ---------- Eingabe ---------- */
const padEl = $('pad');
function setHeld(d) {
  if (d === held) return; held = d; heldAt = performance.now(); if (d) tap = d;
  for (const [k, n] of [['up', 'u'], ['down', 'd'], ['left', 'l'], ['right', 'r']]) padEl.querySelector('.' + n).classList.toggle('on', d === k);
}
function clearInput() { setHeld(null); tap = null; }
const dirOf = (x, y) => Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
let padId = null;
$('controls').addEventListener('pointerdown', e => { e.preventDefault(); padId = e.pointerId; $('controls').setPointerCapture(padId); padMove(e); });
function padMove(e) { const r = padEl.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (Math.hypot(x, y) > 14) setHeld(dirOf(x, y)); }
$('controls').addEventListener('pointermove', e => { if (e.pointerId === padId) padMove(e); });
let sw = null;
$('stage').addEventListener('pointerdown', e => { e.preventDefault(); if (dlg) return tapDialog(); sw = { id: e.pointerId, x: e.clientX, y: e.clientY }; $('stage').setPointerCapture(e.pointerId); });
$('stage').addEventListener('pointermove', e => { if (!sw || e.pointerId !== sw.id) return; const x = e.clientX - sw.x, y = e.clientY - sw.y; if (Math.hypot(x, y) > 22) { setHeld(dirOf(x, y)); sw.x = e.clientX; sw.y = e.clientY; } });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.pointerId === padId) { padId = null; setHeld(null); } if (sw && e.pointerId === sw.id) { sw = null; setHeld(null); } });
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
addEventListener('keydown', e => {
  if (!running) return;
  if (KEYS[e.key]) { e.preventDefault(); if (!e.repeat) setHeld(KEYS[e.key]); }
  else if ((e.key === ' ' || e.key === 'Enter') && dlg && !e.repeat) { e.preventDefault(); tapDialog(); }
});
addEventListener('keyup', e => { if (KEYS[e.key] === held) setHeld(null); });
addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => { clearInput(); if (!document.hidden && ac) ac.resume(); });
for (const ev of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(ev, e => e.preventDefault());

/* ---------- Spielschleife ---------- */
function tryMove() {
  /* Ein Tipp = ein Schritt. Erst längeres Halten läuft weiter. */
  const d = tap || (performance.now() - heldAt > 240 ? held : null); if (!d) return; tap = null;
  const [dx, dy] = DIRS[d], x = P.x + dx, y = P.y + dy; P.dir = d;
  const inside = x >= 0 && x < W && y >= 0 && y < H;
  if (inside && S.can(x, y, dx, dy)) {
    if (C.follow && C.show) move(C, P.x, P.y, .17, .15);
    move(P, x, y); P.steps++; sfx.step();
  } else if (clock > bumpAt) { bumpAt = clock + .45; sfx.bump(); if (inside && S.bump) S.bump(x, y); }
}
function update(dt) {
  clock += dt; P.inv = Math.max(0, P.inv - dt); shake = Math.max(0, shake - dt);
  if (dlg) { tickDialog(dt); return; }
  for (const t of S.timers.slice()) if ((t.t -= dt) <= 0) { S.timers.splice(S.timers.indexOf(t), 1); t.r(); }
  tween(C, dt); (S.boxes || []).forEach(b => tween(b, dt));
  if (tween(P, dt) && !cut) {
    if (S.digit && S.digit.x === P.x && S.digit.y === P.y) {
      digitFound(idx, ...[[['f', 'Ziffer Nummer eins! Und die anderen?'], ['c', 'In deinem PC. Lauf dagegen, ich kenne den Weg. Größtenteils.']],
        [['f', 'Nummer zwei! Und mein PC hat wieder RAM.'], ['c', 'Weiter, bevor ein Browser ihn auffrisst.']],
        [['f', 'Durch! Riecht hier was angebrannt?'], ['c', 'Nur mein Hut. Drei von fünf!']],
        [['f', 'Vier von fünf. Fehlt nur noch …'], ['c', 'Er. Und er hat dich gehört.']],
        [['f', 'Alle fünf! Ab zum Schloss.'], ['c', 'Gutes Team, Fabi. Ich hab eigentlich nur geworfen.']]][idx]);
      return;
    }
    if (S.step) S.step(P.x, P.y);
  }
  if (!P.mv && !cut && !trans && !dlg) tryMove();
  if (S.update) S.update(dt);
  parts = parts.filter(p => (p.t -= dt) > 0); parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 9 * dt; });
}
let K = 1;
function draw(dt) {
  const s = shake > 0 && !calm ? rnd(-2, 2) : 0;
  cx.setTransform(K, 0, 0, K, s * K, 0); cx.imageSmoothingEnabled = false;
  S.draw(cx, clock, dt);
  if (S.digit) drawDigit(S.digit);
  const fabi = () => { if (P.inv > 0 && Math.floor(P.inv * 12) % 2) return; const w = P.mv ? (P.steps % 2 ? 1 : -1) : 0; drawFabi(cx, Math.round(P.px * T), Math.round(P.py * T), P.dir, w, glasses); };
  const claw = () => { if (!C.show) return; if (S.ride) drawClawd(cx, Math.round(P.px * T), Math.round(P.py * T) - 15, clock); else drawClawd(cx, Math.round(C.px * T), Math.round((C.py - (C.hop || 0)) * T), clock); };
  if (S.ride || C.py >= P.py) { fabi(); claw(); } else { claw(); fabi(); }
  parts.forEach(p => box(cx, p.c, p.x * T, p.y * T, 2, 2));
}
function size() {
  const r = $('stage').getBoundingClientRect(), w = Math.floor(Math.min(r.width, r.height * W / H)); if (w < 10) return;
  K = Math.max(2, Math.round(w * (devicePixelRatio || 1) / 144)); cv.width = 144 * K; cv.height = 176 * K;
  cv.style.width = w + 'px'; cv.style.height = Math.floor(w * H / W) + 'px'; if (S) draw(0);
}
addEventListener('resize', size);
let prev = 0;
function frame(now) {
  if (!running) return;
  let dt = Math.min(.1, (now - prev) / 1000 || 0); prev = now;
  if (S && !trans) for (; dt > 0; dt -= .025) update(Math.min(dt, .025));
  if (S) draw(1 / 60);
  requestAnimationFrame(frame);
}

/* ---------- Start & Finale ---------- */
function start(i) {
  audio(); $('title').hidden = true; $('end').hidden = true; glasses = i > 0; running = true; size(); go(i); prev = performance.now(); requestAnimationFrame(frame);
}
function heroArt(t = 1) { const c = $('hero').getContext('2d'); c.clearRect(0, 0, 72, 40); box(c, '#1c312b', 0, 35, 72, 5); c.save(); c.translate(0, 20); drawFabi(c, 10, 0, 'down', 0, true); drawGift(c, 29, 0); drawClawd(c, 47, 0, t); c.restore(); }
function finale(quick) {
  running = false; dlg = null; save(5); $('dialog').hidden = true; $('title').hidden = true; $('end').hidden = false;
  const g = $('gift').getContext('2d'), code = $('code'); let open = !!quick, t0 = performance.now();
  code.innerHTML = ''; const cells = CODE.map(() => code.appendChild(document.createElement('b')));
  if (quick) cells.forEach((b, i) => b.textContent = CODE[i]);
  else {
    let n = 0, k = 0; const iv = setInterval(() => {
      cells.forEach((b, i) => { b.textContent = i < n ? CODE[i] : rnd(0, 9); });
      if (++k % 9 === 0 && n < CODE.length) { n++; beep(500 + n * 120, .1); }
      if (n === CODE.length) { clearInterval(iv); cells.forEach((b, i) => b.textContent = CODE[i]); open = true; sfx.win(); }
    }, 70);
  }
  const cc = $('confetti'), f = cc.getContext('2d'); cc.width = innerWidth; cc.height = innerHeight;
  const cs = [...Array(calm ? 0 : 90)].map(() => ({ x: Math.random() * cc.width, y: -Math.random() * cc.height, v: 60 + Math.random() * 120, s: rnd(4, 9), c: ['#d97757', '#f2c14e', '#8fe3b0', '#f6ead7', '#e04a40'][rnd(0, 4)] }));
  let last = t0;
  (function loop(now) {
    if ($('end').hidden) return; const t = (now - t0) / 1000, dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    g.clearRect(0, 0, 64, 48); const j = open && !calm ? Math.abs(Math.round(Math.sin(t * 6) * 5)) : 0;
    drawFabi(g, 4, 28 - j, 'down', 0, true); drawGift(g, 24, 28, open); drawClawd(g, 44, 28 - (open && !calm ? Math.abs(Math.round(Math.cos(t * 6) * 5)) : 0), t);
    f.clearRect(0, 0, cc.width, cc.height); if (open) cs.forEach(p => { p.y += p.v * dt; if (p.y > cc.height) p.y = -10; f.fillStyle = p.c; f.fillRect(p.x + Math.sin(t * 2 + p.v) * 12, p.y, p.s, p.s); });
    requestAnimationFrame(loop);
  })(t0);
}
$('mute').onclick = () => { muted = !muted; $('mute').classList.toggle('off', muted); $('mute').setAttribute('aria-label', muted ? 'Ton einschalten' : 'Ton ausschalten'); };
$('reset').onclick = () => { if (!cut && !dlg && !trans && idx === 1) go(1, true); };
$('again').onclick = $('replay').onclick = () => { save(0); start(0); };
const st = load();
$('start').textContent = st >= 5 ? 'Code anzeigen' : st > 0 ? 'Weiterspielen' : 'Start'; $('again').hidden = !st;
$('start').onclick = () => { audio(); if (st >= 5) finale(true); else start(Math.min(4, st)); };
heroArt(); setInterval(() => { if (!$('title').hidden) heroArt(performance.now() / 1000); }, 120);

if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__t = { P, C, get S() { return S; }, get idx() { return idx; }, get cut() { return cut || trans; }, get dlg() { return !!dlg; }, go, setHeld };
})();
