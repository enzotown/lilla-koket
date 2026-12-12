// Plays the app as a child would, in a real browser: node verify.cjs [url]
// Drags and taps through all four levels, makes mistakes on purpose, and measures Kotten's corner.
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/';
let fails = 0, checks = 0;
const ok = (cond, what) => { checks++; if (!cond) { fails++; console.log('  FEL:', what); } };

const CORNER = `(() => {
  const W = innerWidth, Z = 80; const hits = [];
  const inZone = (r) => r.width > 0 && r.height > 0 && r.right > 0 && r.left < Z && r.bottom > 0 && r.top < Z;
  const shown = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return false; } return true; };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) { if (!n.textContent.trim() || !shown(n.parentElement)) continue; const r = document.createRange(); r.selectNodeContents(n); if ([...r.getClientRects()].some(inZone)) hits.push('text: ' + n.textContent.trim().slice(0, 30)); }
  for (const el of document.querySelectorAll('img,svg,button,a[href],[role=button],[role=progressbar]')) { if (!shown(el)) continue; if (inZone(el.getBoundingClientRect())) hits.push(el.tagName + ' ' + (el.id || el.className)); }
  return hits;
})()`;

async function state(p) { return p.evaluate(() => window.__koket()); }
async function recipes(p) { return p.evaluate(async () => { const m = await import('./recept.js'); return { R: m.RECIPES, L: m.LEVELS }; }); }

async function center(p, sel) {
  const b = await p.locator(sel).first().boundingBox();
  return b && { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}
async function srcSel(p, thing) {
  return p.evaluate((thing) => {
    if (document.querySelector(`#banken [data-thing="${thing}"]`)) return `#banken [data-thing="${thing}"]`;
    const s = window.__koket();
    const place = Object.entries(s.held).find(([, h]) => h === thing)?.[0];
    return place ? `.plats[data-place="${place}"]` : null;
  }, thing);
}
async function drag(p, thing, place) {
  const sel = await srcSel(p, thing);
  const a = await center(p, sel), b = await center(p, `.plats[data-place="${place}"]`);
  await p.mouse.move(a.x, a.y); await p.mouse.down();
  await p.mouse.move(a.x + 20, a.y + 20, { steps: 3 });
  await p.mouse.move(b.x, b.y, { steps: 8 });
  await p.mouse.up();
  await p.waitForTimeout(120);
}
async function tapDo(p, step) {
  if (step.take) { await p.click(await srcSel(p, step.take)); await p.waitForTimeout(60); }
  await p.click(`.plats[data-place="${step.to}"]`);
  await p.waitForTimeout(120);
}

async function playDish(p, R, how) {
  const s = await state(p);
  const r = R.find((x) => x.id === s.recipe);
  for (let k = 0; k < r.steps.length; k++) {
    const st = r.steps[k];
    if (how === 'drag' && st.take) await drag(p, st.take, st.to); else await tapDo(p, st);
    const after = await state(p);
    ok(after.step === k + 1 || (k === r.steps.length - 1), `${r.id} steg ${k + 1} (${st.text}) gick inte igenom: ${JSON.stringify(after)}`);
  }
  ok(await p.isVisible('#klar'), `${r.id}: rätten är klar visas inte`);
  return r;
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1024, height: 768 } });
  const p = await ctx.newPage();
  const errs = [], audio = new Set(), bad = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('response', (r) => { if (r.url().includes('/ljud/')) audio.add(r.url().split('/ljud/')[1]); if (r.status() >= 400 && !r.url().includes('kotten.js')) bad.push(r.status() + ' ' + r.url()); });
  await p.goto(URL);
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  const { R } = await recipes(p);

  console.log('Startskärmen');
  ok((await p.textContent('h1')).includes('Kotten lagar mat'), 'rubrik');
  ok(/Version 1 · uppdaterad 2026-12-12/.test(await p.textContent('#version')), 'versionsraden');
  ok((await p.$$('.niva')).length === 4, 'fyra nivåer');

  console.log('Nivå 1: dra, med fel med flit');
  await p.click('#spela');
  await p.waitForTimeout(300);
  let s = await state(p);
  ok(s.level === 1 && s.step === 0, 'nivå 1 startar på steg 1');
  const r0 = R.find((x) => x.id === s.recipe);
  // wrong on purpose: the second thing before washing hands
  const other = r0.bench.find((t) => t !== 'tval');
  await drag(p, other, 'skarbrada');
  ok((await state(p)).step === 0, 'fel drag flyttar inte fram');
  ok((await p.textContent('#bubbla')).startsWith('Inte än!'), 'Inte än! vid ett steg för tidigt: ' + await p.textContent('#bubbla'));
  // right thing, wrong place
  await drag(p, 'tval', 'ugn');
  ok((await p.textContent('#bubbla')).startsWith('Nästan!'), 'Nästan! vid rätt sak på fel plats');
  ok(await p.isVisible('#steg li.nu'), 'nivå 1 markerar steget som är nu');
  for (let d = 0; d < 4; d++) {
    await playDish(p, R, 'drag');
    await p.click('#nasta');
    await p.waitForTimeout(150);
  }
  // the dish with mistakes comes back once
  s = await state(p);
  ok(s.round === null || (await p.isVisible('#kok') ? s.round.list.length === 5 : true), 'det missade kommer tillbaka');
  if (await p.isVisible('#kok')) { await playDish(p, R, 'drag'); await p.click('#nasta'); await p.waitForTimeout(150); }
  ok(await p.isVisible('#slut'), 'rundan slutar med resultat');
  ok(/av 4 rätter utan fel/.test(await p.textContent('#slut-rad')), 'X av 4');
  ok((await p.textContent('#kan-nu')).startsWith('Det här kan du nu'), 'det här kan du nu');
  ok(/★/.test(await p.textContent('#slut-stjarnor')), 'stjärnor');

  console.log('Nivå 2: tryck på saken, sedan platsen');
  await p.click('#tillbaka');
  await p.click('.niva:nth-child(2)');
  await p.waitForTimeout(200);
  ok(!(await p.isVisible('#steg li.nu')), 'nivå 2 markerar inget steg');
  for (let d = 0; d < 4; d++) { await playDish(p, R, 'tap'); await p.click('#nasta'); await p.waitForTimeout(120); }
  ok(await p.isVisible('#slut'), 'nivå 2 slutar');

  console.log('Nivå 3: kortet vänds');
  await p.click('#tillbaka');
  await p.click('.niva:nth-child(3)');
  await p.waitForTimeout(200);
  ok(await p.isVisible('#titta'), 'knappen Vänd kortet');
  await p.click('#titta');
  ok(await p.evaluate(() => document.getElementById('recept').classList.contains('vand-ner')), 'kortet ligger upp och ner');
  await p.click('#titta');
  ok(!(await p.evaluate(() => document.getElementById('recept').classList.contains('vand-ner'))), 'Titta visar kortet');
  await p.waitForTimeout(3700);
  ok(await p.evaluate(() => document.getElementById('recept').classList.contains('vand-ner')), 'kortet vänds tillbaka');
  for (let d = 0; d < 4; d++) { await playDish(p, R, d % 2 ? 'tap' : 'drag'); await p.click('#nasta'); await p.waitForTimeout(120); }
  ok(await p.isVisible('#slut'), 'nivå 3 slutar');

  console.log('Nivå 4: skriv receptet');
  await p.click('#tillbaka');
  await p.click('.niva:nth-child(4)');
  await p.waitForTimeout(200);
  for (let d = 0; d < 4; d++) {
    s = await state(p);
    const r = R.find((x) => x.id === s.recipe);
    ok(await p.isDisabled('#laga'), 'Laga är av tills alla kort ligger');
    if (d === 0) {
      // wrong order on purpose: the last step first
      const texts = r.steps.map((x) => x.text);
      const order = [texts.length - 1, ...texts.map((_, k) => k).slice(0, -1)];
      for (const k of order) await p.click(`.stegkort[aria-label="${texts[k]}"]`);
      await p.click('#laga');
      await p.waitForSelector('#steg li.fel', { timeout: 5000 });
      ok((await p.textContent('#bubbla')).startsWith('Oj! Steg ett blev fel.'), 'Oj! Steg ett blev fel.');
      await p.waitForFunction(() => !document.querySelector('#steg li.fel'), null, { timeout: 15000 });
      ok((await p.$$('.stegkort')).length === r.steps.length, 'korten kommer tillbaka till högen');
    }
    for (const st of r.steps) await p.click(`.stegkort[aria-label="${st.text}"]`);
    ok(!(await p.isDisabled('#laga')), 'Laga går att trycka på');
    await p.click('#laga');
    await p.waitForSelector('#klar:not([hidden])', { timeout: 15000 });
    ok(true, 'Kotten lagade efter receptet');
    await p.click('#nasta');
    await p.waitForTimeout(150);
    if (d === 3 && await p.isVisible('#kok')) { // the extra dish
      s = await state(p); const r2 = R.find((x) => x.id === s.recipe);
      for (const st of r2.steps) await p.click(`.stegkort[aria-label="${st.text}"]`);
      await p.click('#laga'); await p.waitForSelector('#klar:not([hidden])', { timeout: 15000 }); await p.click('#nasta');
    }
  }
  ok(await p.isVisible('#slut'), 'nivå 4 slutar');
  ok(await p.isHidden('#vidare'), 'ingen nästa nivå efter nivå 4');

  console.log('Ljud och filer');
  ok(audio.size >= 20, `inspelade repliker hämtades (${audio.size})`);
  ok(!bad.length, 'inga trasiga filer: ' + bad.join(', '));
  ok(!errs.length, 'inga fel i konsolen: ' + errs.join(' | '));

  console.log('Kottens hörn');
  for (const [w, h] of [[1024, 768], [768, 1024], [390, 844]]) {
    const q = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
    await q.goto(URL);
    let hits = await q.evaluate(CORNER); ok(!hits.length, `start ${w}×${h}: ${hits}`);
    await q.click('#spela'); await q.waitForTimeout(300);
    hits = await q.evaluate(CORNER); ok(!hits.length, `kök ${w}×${h}: ${hits}`);
    const small = await q.evaluate(() => [...document.querySelectorAll('#kok button')].filter((x) => x.offsetParent && (x.getBoundingClientRect().width < 44 || x.getBoundingClientRect().height < 44)).map((x) => x.id || x.className));
    ok(!small.length, `knappar under 44 px ${w}×${h}: ${small}`);
    const wide = await q.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    ok(!wide, `ingen sidledes rullning ${w}×${h}`);
    await q.close();
  }
  await b.close();
  console.log(`${checks} kontroller, ${fails ? fails + ' fel' : 'alla rätt'}`);
  process.exit(fails ? 1 : 0);
})();
