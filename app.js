// The engine: screens, the kitchen, dragging, Kotten's voice and the round. What is cooked is in recept.js.
import { PLACES, THINGS, RECIPES, LEVELS, ROUND, SAY, lineId } from './recept.js';

const $ = (id) => document.getElementById(id);
const byId = (list, id) => list.find((x) => x.id === id);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pic = (thingOrPlace) => `bilder/${thingOrPlace.img}.svg`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- kept on this device only ----
const KEY = 'kotten-lagar-mat';
const store = {
  read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  write(patch) { try { localStorage.setItem(KEY, JSON.stringify({ ...this.read(), ...patch })); } catch { /* private mode */ } },
};
const report = (name, value) => window.skolappar?.event(name, value);

// ---- the revision, from <head> ----
(() => {
  const meta = (n) => document.querySelector(`meta[name="skolappar:${n}"]`)?.content?.trim();
  if (meta('version')) $('version').textContent = `Version ${meta('version')}${meta('updated') ? ` · uppdaterad ${meta('updated')}` : ''}`;
})();

// ---- sound: tones made in the browser ----
let soundOn = store.read().sound !== false;
let actx;
function tone(notes) {
  if (!soundOn) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    let at = actx.currentTime;
    for (const [hz, s] of notes) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = hz; g.gain.setValueAtTime(0.12, at); g.gain.exponentialRampToValueAtTime(0.001, at + s);
      o.connect(g).connect(actx.destination); o.start(at); o.stop(at + s); at += s * 0.8;
    }
  } catch { /* no sound here */ }
}
const sounds = {
  right: () => tone([[660, 0.1], [880, 0.16]]),
  wrong: () => tone([[260, 0.18], [220, 0.22]]),
  done: () => tone([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]]),
};

// ---- Kotten's voice: recorded lines (ljud/<id>.mp3), played one after another (a queue). Only what the
// child just did may cut a line off. No browser speech: a line without a file is only shown. ----
let queue = [];
let playing = null;
function playNext() {
  if (playing || !queue.length) return;
  const text = queue.shift();
  if (!soundOn) { queue = []; return; }
  const a = new Audio(`ljud/${lineId(text)}.mp3`);
  playing = a;
  const next = () => { if (playing === a) { playing = null; playNext(); } };
  a.addEventListener('ended', next);
  a.addEventListener('error', next);
  a.play().catch(next);
}
function stopVoice() { queue = []; if (playing) { playing.pause(); playing = null; } }
function say(lines, { mood, now = false, good = false } = {}) {
  lines = (Array.isArray(lines) ? lines : [lines]).filter(Boolean);
  if (now) stopVoice();
  $('bubbla').textContent = lines.join(' ');
  $('bubbla').classList.toggle('bra', good);
  if (mood) setMood(mood);
  queue.push(...lines);
  playNext();
}
const voiceDone = () => new Promise((r) => { const t = setInterval(() => { if (!playing && !queue.length) { clearInterval(t); r(); } }, 120); });
function setMood(m) { $('kotten').src = `kotten/${m}.svg`; }

function paintSound() {
  for (const b of [$('ljud1'), $('ljud2')]) {
    b.textContent = soundOn ? '🔊' : '🔇';
    b.setAttribute('aria-pressed', String(soundOn));
    b.setAttribute('aria-label', soundOn ? 'Ljud på' : 'Ljud av');
  }
}
for (const b of [$('ljud1'), $('ljud2')]) b.addEventListener('click', () => {
  soundOn = !soundOn; store.write({ sound: soundOn });
  if (!soundOn) { stopVoice(); report('sound_off'); }
  paintSound();
});

// ---- screens ----
const show = (name) => ['start', 'kok', 'slut'].forEach((s) => { $(s).hidden = s !== name; });

function paintLevels() {
  const saved = store.read();
  const cur = saved.level || 1;
  const box = $('nivaer');
  box.replaceChildren();
  for (const l of LEVELS) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'niva';
    b.setAttribute('aria-current', String(l.n === cur));
    const best = saved.best?.[l.n] || 0;
    b.innerHTML = `<b>${l.n}. ${l.name}</b><span>${l.short}</span><span class="st" aria-label="${best} av 3 stjärnor">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</span>`;
    b.addEventListener('click', () => startRound(l.n));
    box.append(b);
  }
}

// ---- the round ----
let round = null; // { level, list, at, clean, missed: [], extra }
let dish = null;  // { r, i, bench, held, sel, misses, hidden, build }
let busy = false;

function startRound(n) {
  const level = byId(LEVELS.map((l) => ({ ...l, id: l.n })), n);
  store.write({ level: n });
  const list = shuffle(level.pick).slice(0, ROUND);
  round = { level, list, at: 0, clean: 0, missed: [], extra: false };
  show('kok');
  $('niva-namn').innerHTML = `Nivå ${n}<span class="lang"> · ${level.name}</span>`;
  report('round_start');
  report('level', n);
  stopVoice();
  say(level.intro, { mood: 'hej' });
  startDish();
}

function paintDots() {
  const box = $('ratter');
  box.replaceChildren();
  for (let k = 0; k < round.list.length; k++) {
    const i = document.createElement('i');
    if (k < round.at) i.className = 'gjord'; else if (k === round.at) i.className = 'nu';
    box.append(i);
  }
  box.setAttribute('aria-valuemax', String(round.list.length));
  box.setAttribute('aria-valuenow', String(round.at));
}

function startDish() {
  const r = byId(RECIPES, round.list[round.at]);
  dish = { r, i: 0, bench: r.bench.slice(), held: { ...(r.start || {}) }, sel: null, misses: 0, stepMisses: 0, hidden: false, build: null };
  $('recept-namn').textContent = r.name;
  $('klar').hidden = true;
  $('banken').hidden = false;
  $('recept').classList.remove('vand-ner');
  $('vand').hidden = true;
  $('bygg').hidden = true;
  $('las').hidden = false;
  paintDots();
  const n = round.level.n;
  if (n === 4) {
    dish.build = { pool: shuffle(r.steps.map((_, k) => k)), order: [] };
    $('bygg').hidden = false;
    $('las').hidden = true;
    say([r.intro, SAY.bygg], { mood: 'vantar' });
  } else if (n === 3) {
    // the card starts face up; "Vänd kortet" or the first move turns it
    dish.hidden = 'face-up';
    $('vand').hidden = false;
    $('titta').textContent = 'Vänd kortet';
    say(r.intro, { mood: 'granskar' });
  } else {
    say(n === 1 ? [r.intro, r.steps[0].text] : [r.intro], { mood: 'vantar' });
  }
  paint();
}

// ---- painting ----
function stepPics(s) {
  const take = s.take ? `<img src="${pic(THINGS[s.take])}" alt="">` : '<span class="pil" aria-hidden="true">👆</span>';
  return `<span class="bilder">${take}<span class="pil" aria-hidden="true">→</span><img src="${pic(byId(PLACES, s.to))}" alt=""></span>`;
}

function paintRecipe() {
  const ol = $('steg');
  ol.replaceChildren();
  const n = round.level.n;
  dish.r.steps.forEach((s, k) => {
    const li = document.createElement('li');
    if (n === 4) {
      const placed = dish.build.order[k];
      if (placed === undefined) {
        li.className = 'tom';
        li.innerHTML = `<span class="nr"><span>${k + 1}</span></span><span></span><span class="text">Steg ${k + 1}</span>`;
      } else {
        const ps = dish.r.steps[placed];
        li.className = 'lagd' + (dish.build.wrongAt === k ? ' fel' : '');
        li.innerHTML = `<span class="nr"><span>${k + 1}</span></span>${stepPics(ps)}<span class="text">${ps.text}</span>`;
        li.setAttribute('role', 'button');
        li.setAttribute('aria-label', `Steg ${k + 1}: ${ps.text} Tryck för att ta bort.`);
        li.addEventListener('click', () => unplace(k));
      }
    } else {
      li.className = k < dish.i ? 'gjord' : (n === 1 && k === dish.i ? 'nu' : '');
      li.innerHTML = `<span class="nr"><span>${k + 1}</span></span>${stepPics(s)}<span class="text">${s.text}</span>`;
    }
    ol.append(li);
  });
  if (n === 4) paintPile();
}

function paintPile() {
  const box = $('kort-hog');
  box.replaceChildren();
  for (const k of dish.build.pool) {
    const s = dish.r.steps[k];
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'stegkort';
    b.innerHTML = `${stepPics(s)}<span class="text">${s.text}</span>`;
    b.setAttribute('aria-label', s.text);
    b.addEventListener('click', () => place(k));
    box.append(b);
  }
  $('laga').disabled = dish.build.order.length !== dish.r.steps.length || busy;
}

function thingEl(id, cls = 'sak') {
  const t = THINGS[id];
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls + (t.clean ? ' ren' : '');
  b.dataset.thing = id;
  b.setAttribute('aria-label', t.name);
  b.innerHTML = `<img src="${pic(t)}" alt="">`;
  return b;
}

function paintKitchen() {
  const bench = $('banken');
  bench.replaceChildren();
  for (const id of dish.bench) {
    const b = thingEl(id);
    if (dish.sel?.from === 'bench' && dish.sel.id === id) b.classList.add('vald');
    wireDrag(b, { from: 'bench', id });
    bench.append(b);
  }
  const box = $('platser');
  box.replaceChildren();
  for (const p of PLACES) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'plats'; b.dataset.place = p.id;
    const h = dish.held[p.id];
    const t = h && THINGS[h];
    b.setAttribute('aria-label', t ? `${p.name} med ${t.name}` : p.name);
    b.innerHTML = `${t?.full ? '' : `<img class="bas" src="${pic(p)}" alt="">`}${t ? `<span class="haller${t.full ? ' full' : ''}${t.clean ? ' ren' : ''}"><img src="${pic(t)}" alt=""></span>` : ''}<span class="namn">${p.name}</span>`;
    if (dish.sel?.from === p.id) b.classList.add('vald');
    wireDrag(b, { from: p.id, id: h || null });
    box.append(b);
  }
}

function paint() { paintRecipe(); paintKitchen(); }

// ---- dragging, or a tap on the thing and a tap on the place ----
let drag = null;
function wireDrag(el, src) {
  el.addEventListener('pointerdown', (e) => {
    if (busy || round.level.n === 4) return;
    drag = { el, src, x: e.clientX, y: e.clientY, moved: false, ghost: null, pid: e.pointerId };
    try { el.setPointerCapture(e.pointerId); } catch { /* fine */ }
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag || drag.el !== el || !src.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) {
      drag.moved = true;
      const g = document.createElement('div');
      g.className = 'drar';
      g.innerHTML = `<img src="${pic(THINGS[src.id])}" alt="">`;
      document.body.append(g);
      drag.ghost = g;
    }
    if (drag.moved) {
      drag.ghost.style.left = `${e.clientX}px`; drag.ghost.style.top = `${e.clientY}px`;
      const over = placeAt(e.clientX, e.clientY);
      document.querySelectorAll('.plats.mal').forEach((p) => { if (p !== over) p.classList.remove('mal'); });
      if (over && over.dataset.place !== src.from) over.classList.add('mal');
    }
  });
  const end = (e, cancel) => {
    if (!drag || drag.el !== el) return;
    const d = drag; drag = null;
    d.ghost?.remove();
    document.querySelectorAll('.plats.mal').forEach((p) => p.classList.remove('mal'));
    if (cancel) return;
    if (d.moved) {
      const over = placeAt(e.clientX, e.clientY);
      if (over && over.dataset.place !== src.from) attempt(src, over.dataset.place);
    } else tap(src);
  };
  el.addEventListener('pointerup', (e) => end(e, false));
  el.addEventListener('pointercancel', (e) => end(e, true));
  // keyboard: Enter/Space on a button is a click without pointer events
  el.addEventListener('click', (e) => { if (e.detail === 0) tap(src); });
}
function placeAt(x, y) {
  return document.elementsFromPoint(x, y).map((el) => el.closest?.('.plats')).find(Boolean) || null;
}

function tap(src) {
  if (busy) return;
  const step = dish.r.steps[dish.i];
  if (src.from === 'bench') {
    dish.sel = dish.sel?.from === 'bench' && dish.sel.id === src.id ? null : src;
    paintKitchen();
    return;
  }
  // a place
  if (dish.sel && dish.sel.from !== src.from) { const s = dish.sel; dish.sel = null; attempt(s, src.from); return; }
  if (!step.take && step.to === src.from) { attempt({ from: src.from, id: null }, src.from); return; }
  if (src.id && dish.sel?.from !== src.from) { dish.sel = src; paintKitchen(); return; }
  if (dish.sel?.from === src.from) { dish.sel = null; paintKitchen(); return; }
  if (!step.take) { attempt({ from: src.from, id: null }, src.from); return; }
  say(SAY.valj, { now: true, mood: 'vantar' });
}

// ---- a move ----
function attempt(src, to) {
  if (busy || !dish) return;
  if (dish.hidden === 'face-up') flipDown(true);
  const step = dish.r.steps[dish.i];
  const took = src.id;
  const right = step.to === to && (step.take ? took === step.take : (src.from === to));
  dish.sel = null;
  if (!right) return miss(step, took, to);
  apply(step);
  sounds.right();
  pulse(to, step.take ? 'pang' : 'vispa');
  dish.i += 1;
  dish.stepMisses = 0;
  if (dish.i >= dish.r.steps.length) { paint(); return dishDone(); }
  paint();
  if (round.level.n === 1) say(dish.r.steps[dish.i].text, { now: true, mood: 'gillar' });
  else { $('bubbla').textContent = 'Bra!'; $('bubbla').classList.add('bra'); setMood('gillar'); }
}

function apply(step) {
  if (step.take) {
    const bi = dish.bench.indexOf(step.take);
    if (bi >= 0) dish.bench.splice(bi, 1);
    else for (const [p, h] of Object.entries(dish.held)) if (h === step.take) delete dish.held[p];
  }
  if (step.becomes) dish.held[step.to] = step.becomes;
}

function pulse(placeId, cls) {
  const el = document.querySelector(`.plats[data-place="${placeId}"]`);
  if (!el) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
}

function miss(step, took, to) {
  sounds.wrong();
  pulse(to, 'skak');
  dish.misses += 1;
  dish.stepMisses += 1;
  report('hint');
  paintKitchen();
  const lines = (took === step.take) ? [SAY.nastan, step.text] : [SAY.inteAn, step.why];
  say(lines, { now: true, mood: 'forsok' });
  // remembering: after two tries on the same step the card is shown for a moment
  if (dish.hidden === 'down' && dish.stepMisses >= 2) peek(false);
}

// ---- level 3: the card is turned ----
function flipDown(early) {
  dish.hidden = 'down';
  $('recept').classList.add('vand-ner');
  $('titta').textContent = 'Titta på receptet';
  if (!early) say(SAY.vand, { now: true, mood: 'granskar' });
}
let peekTimer = null;
function peek(asked) {
  if (asked) report('hint');
  $('recept').classList.remove('vand-ner');
  clearTimeout(peekTimer);
  peekTimer = setTimeout(() => { if (dish?.hidden === 'down') $('recept').classList.add('vand-ner'); }, 3500);
  if (asked) say(SAY.titta, { now: true, mood: 'vantar' });
}
$('titta').addEventListener('click', () => {
  if (round.level.n !== 3) return;
  if (dish.hidden === 'down') peek(true);
  else flipDown(false);
});
// ---- level 4: the child writes the recipe, Kotten cooks it ----
function place(k) {
  if (busy) return;
  const b = dish.build;
  b.wrongAt = undefined;
  b.pool.splice(b.pool.indexOf(k), 1);
  b.order.push(k);
  paintRecipe();
}
function unplace(slot) {
  if (busy) return;
  const b = dish.build;
  b.wrongAt = undefined;
  const removed = b.order.splice(slot);
  b.pool.push(...removed);
  paintRecipe();
}
$('laga').addEventListener('click', cook);

async function cook() {
  if (busy) return;
  busy = true;
  $('laga').disabled = true;
  const r = dish.r;
  dish.bench = r.bench.slice(); dish.held = { ...(r.start || {}) }; dish.i = 0;
  paintKitchen();
  say(SAY.lagaStart, { now: true, mood: 'granskar' });
  await wait(900);
  for (let k = 0; k < r.steps.length; k++) {
    const want = r.steps[k];
    const got = r.steps[dish.build.order[k]];
    if (got !== want) {
      dish.build.wrongAt = k;
      dish.misses += 1;
      report('hint');
      sounds.wrong();
      paintRecipe();
      say([SAY.lagaFel[k], want.why], { now: true, mood: 'forsok' });
      await voiceDone();
      await wait(600);
      // keep the steps that were right; the rest go back to the pile
      const back = dish.build.order.splice(k);
      dish.build.pool.push(...shuffle(back));
      dish.build.wrongAt = undefined;
      dish.bench = r.bench.slice(); dish.held = { ...(r.start || {}) };
      busy = false;
      paint();
      return;
    }
    await fly(want);
    apply(want);
    dish.i = k + 1;
    sounds.right();
    paintKitchen();
    pulse(want.to, want.take ? 'pang' : 'vispa');
    await wait(450);
  }
  busy = false;
  dishDone();
}

// a thing flies from where it is to its place
async function fly(step) {
  if (!step.take) return;
  const from = document.querySelector(`[data-thing="${step.take}"]`) ||
    [...document.querySelectorAll('.plats')].find((p) => dish.held[p.dataset.place] === step.take);
  const to = document.querySelector(`.plats[data-place="${step.to}"]`);
  if (!from || !to) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const g = document.createElement('div');
  g.className = 'flyger';
  g.innerHTML = `<img src="${pic(THINGS[step.take])}" alt="">`;
  g.style.left = `${a.left + a.width / 2}px`; g.style.top = `${a.top + a.height / 2}px`;
  document.body.append(g);
  await wait(30);
  g.style.left = `${b.left + b.width / 2}px`; g.style.top = `${b.top + b.height / 2}px`;
  await wait(matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 600);
  g.remove();
}

// ---- a dish is ready: it stays until the child presses Nästa ----
function dishDone() {
  sounds.done();
  const last = dish.r.steps[dish.r.steps.length - 1];
  const t = THINGS[last.becomes];
  $('klar-bild').src = pic(t);
  $('klar-bild').alt = t.name;
  $('klar-text').textContent = dish.r.done.replace(' Smaklig måltid!', '');
  $('banken').hidden = true;
  $('klar').hidden = false;
  $('vand').hidden = true;
  $('bygg').hidden = true;
  $('recept').classList.remove('vand-ner');
  dish.hidden = false;
  paintRecipe();
  if (round.level.n === 4) document.querySelectorAll('#steg li').forEach((li) => li.classList.add('gjord'));
  say(dish.r.done, { now: true, mood: 'jublar', good: true });
  const isExtra = round.extra && round.at === round.list.length - 1;
  if (!isExtra) { if (dish.misses === 0) round.clean += 1; else round.missed.push(dish.r.id); }
  $('nasta').focus({ preventScroll: true });
}

$('nasta').addEventListener('click', () => {
  round.at += 1;
  // what was hard comes back once, at the end of the round
  if (round.at === round.list.length && !round.extra && round.missed.length) {
    round.extra = true;
    round.list.push(round.missed[0]);
    stopVoice();
    say(SAY.enGang, { mood: 'vantar' });
  }
  if (round.at >= round.list.length) return endRound();
  startDish();
});

// ---- the end of a round ----
function endRound() {
  const n = round.level.n;
  const clean = round.clean;
  const stars = clean >= ROUND ? 3 : clean >= 2 ? 2 : 1;
  const saved = store.read();
  const best = { ...(saved.best || {}) };
  best[n] = Math.max(best[n] || 0, stars);
  const next = n < LEVELS.length && clean >= 3 ? n + 1 : n;
  store.write({ best, level: next });
  report('round_done', Math.round((clean / ROUND) * 100));
  show('slut');
  $('slut-stjarnor').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  $('slut-stjarnor').setAttribute('aria-label', `${stars} av 3 stjärnor`);
  $('slut-rad').textContent = `${clean} av ${ROUND} rätter utan fel.`;
  $('kan-nu').textContent = round.level.learned;
  $('vidare').hidden = n >= LEVELS.length;
  $('vidare').textContent = 'Nästa nivå';
  stopVoice();
  $('bubbla').textContent = '';
  queue.push(SAY.rundaKlar, round.level.learned);
  playNext();
}
$('igen').addEventListener('click', () => startRound(round.level.n));
$('vidare').addEventListener('click', () => startRound(Math.min(round.level.n + 1, LEVELS.length)));
$('tillbaka').addEventListener('click', () => { stopVoice(); paintLevels(); show('start'); });
$('hem').addEventListener('click', () => { stopVoice(); busy = false; paintLevels(); show('start'); });
$('las').addEventListener('click', () => {
  if (!dish) return;
  const s = dish.r.steps[Math.min(dish.i, dish.r.steps.length - 1)];
  say(s.text, { now: true });
});
$('spela').addEventListener('click', () => startRound(store.read().level || 1));

paintSound();
paintLevels();
show('start');

// test hook
window.__koket = () => ({ level: round?.level.n, recipe: dish?.r.id, step: dish?.i, bench: dish?.bench, held: dish?.held, round: round && { at: round.at, list: round.list, clean: round.clean } });
