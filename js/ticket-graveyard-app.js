(() => {
  const $ = id => document.getElementById(id);
  const SAMPLE = [7, 14, 22, 31, 38, 9];
  const BACK = 'assets/tarot/Cover.jpg';
  const LIMIT = 10000, SETTLE = 450;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const SHOVEL = '<svg class="shovel{c}" viewBox="0 0 22 26"><rect x="9" y="0" width="4" height="13" fill="#1B1A17"/><rect x="5" y="0" width="12" height="3" fill="#1B1A17"/><path d="M3 12h16v6l-8 7-8-7z" fill="#5A3E22" stroke="#1B1A17" stroke-width="2"/></svg>';
  const ULINE = '<svg class="uline" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2 7 C 20 2, 35 11, 52 6 S 85 3, 98 8"/></svg>';
  const STRIKE = '<svg class="strike" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2 62 C 30 44, 60 58, 98 36"/><path pathLength="1" d="M4 38 C 35 56, 70 44, 96 64"/></svg>';
  const SEAL = (() => {
    let d = '';
    for (let k = 0; k <= 24; k++) {
      const a = k / 24 * Math.PI * 2, r = 45 + (k % 2 ? 2.5 : -1) + Math.sin(k * 2.3) * 1.5;
      d += (k ? 'L' : 'M') + (50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a)).toFixed(1);
    }
    return `<svg class="seal" viewBox="0 0 100 100" aria-hidden="true"><path d="${d}Z" fill="#A92E20" stroke="#1B1A17" stroke-width="3"/><circle cx="50" cy="50" r="34" fill="none" stroke="#FFF6DC" stroke-width="2" stroke-dasharray="3 3"/><text x="50" y="34" text-anchor="middle" font-family="Bungee, Impact" font-size="10" fill="#FFF6DC">VERIFIED</text><text x="50" y="61" text-anchor="middle" font-family="Bungee, Impact" font-size="26" fill="#FFF6DC">M</text><text x="50" y="76" text-anchor="middle" font-family="Bungee, Impact" font-size="8.5" fill="#FFF6DC">BY THE DEAD</text></svg>`;
  })();
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const STEPS = [
    { id: 'hello', panel: 'hello', label: 'Hello', title: 'The Index', next: 'Start the Game →' },
    { id: 'ticket', panel: 'ticket', label: 'Ticket', title: "Tonight's Contestant", next: "Let's dig →" },
    { id: 'r1', panel: 'round', label: 'R1', title: 'Round One', round: 0 },
    { id: 'r2', panel: 'round', label: 'R2', title: 'Round Two', round: 1 },
    { id: 'r3', panel: 'round', label: 'R3', title: 'Round Three', round: 2 },
    { id: 'stone', panel: 'stone', label: 'Stone', title: 'Plate VI', next: 'Bonus round →' },
    { id: 'cards', panel: 'cards', label: 'Cards', title: 'The Tucked Cards', next: 'To the torn page →' },
    { id: 'share', panel: 'share', label: 'Share', title: 'The Torn Page', next: null }
  ];
  const LAST = STEPS.length - 1;

  // Everything below is built per ticket by LedgerReading.buildReading (js/ledger-reading.js) from the
  // historical drawings, so every valid ticket gets its own questions, answers, stone and tarot spread.
  let ROUNDS = [], CARDS = [], GUESSES = [], GUESS_LINE = [], GUESS_ANSWER = 0, READING = null;
  let DRAWINGS = null, dataError = null;
  const DECK = typeof TAROT_DECK !== 'undefined' ? TAROT_DECK : [];
  const fmtN = n => n.toLocaleString('en-US');
  const pad2 = n => String(n).padStart(2, '0');
  const ballsHTML = (whites, pb, hit, pbHit) => whites.map(n => `<span class="ball${hit && hit.has(n) ? ' hit' : ''}">${pad2(n)}</span>`).join('') + `<span class="ball pb${pbHit ? ' hit' : ''}">${pad2(pb)}</span>`;
  const ticketLabel = (whites, pb) => `${whites.join(', ')}, red ball ${pb}`;

  const mort = $('mort'), bubble = $('bubble'), lineEl = $('line'), ghost = $('ghost'), nib = $('nib'), hint = $('hint'), live = $('live');
  const nextBtn = $('next'), backBtn = $('back'), candle = $('candle'), root = document.documentElement;
  let quiet = false, booted = false, step = 0, furthest = 0, hist = [];
  let sayTimer = null, settleTimer = null, sayDone = null, pending = null, full = '';
  let fuseTimer = null, left = LIMIT, paused = false;
  let rounds = [null, null, null];
  let cards = { guess: null, dealt: 0 };
  let tx = null, queued = null, covered = false;   // the Inkwell: running change, one queued change, old page under ink
  const stageEl = $('stage'), pageR = $('pageR');

  // ---------- Ribbon bookmarks ----------
  $('pips').innerHTML = STEPS.map((s, i) => `<li><button class="rib" type="button" data-s="${i}"><span>${s.label.toUpperCase()}</span></button></li>`).join('');
  const ribs = [...$('pips').querySelectorAll('.rib')];
  function canJump(i) { return i !== step && i <= furthest && (i <= 1 || (!!READING && currentKey() === READING.key)); }
  function renderRibbons() {
    ribs.forEach((b, i) => {
      const s = STEPS[i], on = i === step, ok = canJump(i), seen = i <= furthest;
      b.className = 'rib' + (on ? ' on' : seen ? ' done' : '');
      b.disabled = !ok;
      if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.setAttribute('aria-label', `Step ${i + 1} of 8, ${s.label}: ` + (on ? 'this page' : ok ? 'completed, turn to it' : seen ? 'completed' : 'not reached yet'));
    });
  }
  $('pips').addEventListener('click', e => {
    const b = e.target.closest('.rib'); if (!b || b.disabled) return;
    const i = Number(b.dataset.s);
    request(() => { if (canJump(i)) turnTo(i, true, ribs[i]); });
  });

  // ---------- The unseen hand writes Mort's lines ----------
  // Two speakers share the entry: Mort hosts, Tomba hosts the bonus round and reads the cards. Only one figure shows at a time.
  const SPEAKERS = { mort: { fig: mort.closest('.figure'), svg: mort, name: 'Mort' }, tomba: { fig: $('tombaFig'), svg: $('tomba'), name: 'Tomba' } };
  let talker = SPEAKERS.mort;
  function setSpeaker(who) {
    const s = SPEAKERS[who] || SPEAKERS.mort;
    if (s === talker) return;
    talker.svg.classList.remove('talking');
    talker.fig.hidden = true; s.fig.hidden = false; talker = s;
    bubble.setAttribute('aria-label', s.name + ' says');
  }
  // Lines may carry light markup: *words* are emphasised, [words](next) is a link that presses the main button.
  const MARK = /\*([^*]+)\*|\[([^\]]+)\]\((\w+)\)/g;
  function parseLine(src) {
    const segs = []; let last = 0, m;
    MARK.lastIndex = 0;
    while ((m = MARK.exec(src))) {
      if (m.index > last) segs.push({ s: src.slice(last, m.index) });
      segs.push(m[1] !== undefined ? { s: m[1], em: true } : { s: m[2], act: m[3] });
      last = MARK.lastIndex;
    }
    if (last < src.length) segs.push({ s: src.slice(last) });
    return segs;
  }
  const unmark = src => src.replace(MARK, (_, em, link) => em !== undefined ? em : link);
  // HTML for characters [from, to) of the line. Characters from `wet` on are still wet ink. Links are only live once dry.
  function inkHTML(segs, from, to, wet = to, live = false) {
    let o = 0, html = '';
    for (const g of segs) {
      const a = Math.max(from, o), b = Math.min(to, o + g.s.length);
      if (a < b) {
        const w = Math.max(a, Math.min(b, wet));
        let inner = esc(g.s.slice(a - o, w - o));
        if (w < b) inner += '<span class="wet">' + esc(g.s.slice(w - o, b - o)) + '</span>';
        if (g.em) inner = '<strong class="hl">' + inner + '</strong>';
        else if (g.act) inner = live ? `<button type="button" class="say-link" data-act="${esc(g.act)}">${inner}</button>` : `<span class="say-link">${inner}</span>`;
        html += inner;
      }
      o += g.s.length;
    }
    return html;
  }
  let segs = [];
  function dryLine() {
    lineEl.innerHTML = inkHTML(segs, 0, full.length, full.length, true);
    // The live region already speaks the line; only expose the written copy when it holds a link to reach
    if (segs.some(g => g.act)) lineEl.removeAttribute('aria-hidden'); else lineEl.setAttribute('aria-hidden', 'true');
  }
  function say(host, plain, done, who) {
    clearInterval(sayTimer); sayTimer = null; clearTimeout(settleTimer); pending = null;
    setSpeaker(who);
    const src = quiet ? (plain || host) : host;
    segs = parseLine(src);
    const text = unmark(src);
    full = text; sayDone = done || null;
    live.textContent = (talker === SPEAKERS.tomba ? 'Tomba: ' : '') + text;
    lineEl.className = 'line'; lineEl.setAttribute('aria-hidden', 'true');
    if (quiet || reduced) {
      dryLine(); ghost.textContent = ''; nib.hidden = true; hint.hidden = true;
      const d = sayDone; sayDone = null; if (d) d(); light(); return;
    }
    let i = 0;
    lineEl.textContent = ''; ghost.innerHTML = inkHTML(segs, 0, text.length); lineEl.classList.add('writing');
    nib.hidden = false; hint.hidden = false; talker.svg.classList.add('talking');
    sayTimer = setInterval(() => {
      i += 1;
      const k = Math.max(0, i - 7);
      lineEl.innerHTML = inkHTML(segs, 0, i, k);
      ghost.innerHTML = inkHTML(segs, i, text.length);
      if (i >= text.length) inkDries();
    }, 24);
    light();
  }
  function inkDries() {
    clearInterval(sayTimer); sayTimer = null;
    dryLine(); ghost.textContent = '';
    nib.hidden = true; hint.hidden = true; talker.svg.classList.remove('talking');
    lineEl.className = 'line'; void lineEl.offsetWidth; lineEl.className = 'line settle';
    pending = sayDone; sayDone = null;
    settleTimer = setTimeout(flushPending, SETTLE);   // once the ink has dried, whatever waits may appear
  }
  function flushPending() {
    clearTimeout(settleTimer);
    const d = pending; pending = null; if (d) d();
    light();
  }
  function hurry() { if (sayTimer) inkDries(); else if (pending) flushPending(); }
  bubble.addEventListener('click', hurry);
  bubble.addEventListener('keydown', e => { if (e.target.closest('.say-link')) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hurry(); } });
  // A link in the line does exactly what the main button does. Stop the click reaching the bubble, or it would hurry the next line.
  lineEl.addEventListener('click', e => {
    const a = e.target.closest('button.say-link'); if (!a) return;
    e.stopPropagation();
    if (a.dataset.act === 'next') nextBtn.click();
  });

  // ---------- Score ----------
  const roundPts = () => rounds.filter((s, i) => s && s.pick === ROUNDS[i].answer).length;
  const bonusPt = () => (cards.guess !== null && cards.guess === GUESS_ANSWER && cards.dealt >= 2 ? 1 : 0);
  function renderScore() {
    const rp = roundPts(), total = rp + bonusPt();
    const lit = [0, 1, 2].map(i => i < rp).concat(bonusPt() === 1);
    $('shovels').innerHTML = lit.map((on, i) => SHOVEL.replace('{c}', (on ? ' on' : '') + (i === 3 ? ' bonus' : ''))).join('');
    $('scoreN').textContent = total + '/4';
    $('scoreSr').textContent = `Score: ${total} of 4 shovels`;
  }

  // ---------- The register line (ticket entry) ----------
  // Skull of light (from 11D): settles onto a box once its number is accepted
  const SKULL = '<svg viewBox="0 0 24 22"><path d="M12 1C5 1 2 6 2 10c0 3 2 5 4 6v4h12v-4c2-1 4-3 4-6C22 6 19 1 12 1z" fill="#FFF3B8" stroke="#1B1A17" stroke-width="1.6"/><circle cx="8" cy="10" r="2.6" fill="#1B1A17"/><circle cx="16" cy="10" r="2.6" fill="#1B1A17"/><path d="M11 14l1-2 1 2z" fill="#1B1A17"/><path d="M9 20v-3M12 20v-3M15 20v-3" stroke="#1B1A17" stroke-width="1.2"/></svg>';
  const errorsEl = $('errors');
  const inputs = SAMPLE.map((_, i) => {
    const pb = i === 5, wrap = document.createElement('label');
    wrap.className = 'field' + (pb ? ' pb' : '');
    wrap.innerHTML = `<input inputmode="numeric" maxlength="2" autocomplete="off" aria-describedby="errors"><span>${pb ? 'Red ball' : 'Ball ' + (i + 1)}</span><span class="blot" aria-hidden="true"></span><span class="skull" aria-hidden="true">${SKULL}</span>`;
    $('fields').appendChild(wrap);
    return wrap.querySelector('input');
  });
  const WORDS = { 7: 'Seven! Every lucky-number fan on earth picked that one, and the machine still shrugs.',
    14: 'Fourteen. Two weeks. A fortnight of hoping.', 22: 'Twenty-two. Two little ducks. Quack.',
    31: 'Thirty-one. Solid. Says nothing, wins nothing.', 38: "Thirty-eight. Fine. I've buried worse.",
    13: "Thirteen. Brave. The machine isn't superstitious, so neither am I.", 69: 'Sixty-nine. Top of the yard. Nice view up there.' };
  const SPARE = ["{n}. Noted. The balls don't remember either.", "{n}. Fair pick. The odds don't care, which is honestly restful.",
    '{n}. Into the register it goes.', "{n}. Hm. The machine's never heard of it, and it never will. Nothing personal."];
  function problem(i) {
    const v = inputs[i].value;
    if (v === '') return null;
    const n = Number(v), pb = i === 5, max = pb ? 26 : 69;
    if (n < 1 || n > max) {
      return pb ? { host: `The red one only goes up to 26. ${v} won't fit in that box.`, plain: 'Red ball must be 1–26.' }
        : n === 0 ? { host: "Zero isn't a ball. It's a mood. The hand smudged it.", plain: 'White balls must be 1–69.' }
        : { host: `69's the far wall of this graveyard. ${v} is in the car park.`, plain: 'White balls must be 1–69.' };
    }
    if (!pb && inputs.slice(0, 5).some((o, j) => j !== i && o.value !== '' && Number(o.value) === n)) {
      return { host: `You've already buried a ${n}. One body per plot.`, plain: `${n} is already used. White balls must all be different.` };
    }
    return null;
  }
  let lastErr = '';
  function validate() {
    const msgs = [];
    inputs.forEach((inp, i) => { const p = problem(i); inp.setAttribute('aria-invalid', p ? 'true' : 'false'); if (p) msgs.push(p.plain);
      inp.parentNode.classList.toggle('placed', inp.value !== '' && inp.dataset.said === inp.value && !p); });
    const txt = msgs.length ? 'Correction: ' + [...new Set(msgs)].join(' ') : '';
    if (txt !== lastErr) {
      errorsEl.textContent = txt; lastErr = txt;
      errorsEl.classList.remove('fresh'); if (txt) { void errorsEl.offsetWidth; errorsEl.classList.add('fresh'); }
    }
    const ok = !msgs.length && inputs.every(inp => inp.value !== '');
    if (STEPS[step].id === 'ticket') nextBtn.disabled = !ok || !DRAWINGS;
    return ok;
  }
  const ticketOK = () => !inputs.some((_, i) => problem(i)) && inputs.every(inp => inp.value !== '');
  function inkIn(inp) {
    const f = inp.parentNode, ok = inp.value && !problem(inputs.indexOf(inp));
    f.classList.remove('inked', 'placed');
    if (ok) { void f.offsetWidth; f.classList.add('inked', 'placed'); }   // ink settles, the skull drops in
  }
  function react(i) {
    const inp = inputs[i], n = Number(inp.value), p = problem(i);
    if (inp.value === '' || inp.dataset.said === inp.value) return;
    inp.dataset.said = inp.value;
    inkIn(inp);
    if (p) { say(p.host, p.plain); return; }
    if (validate()) { say("That's the full line-up, inked in. Hit [Let's dig](next) and I'll get the shovel out.", "All six numbers entered. Press [Let's dig](next)."); renderRibbons(); return; }
    if (i === 5) { say(n === 9 ? 'Red ball, nine. That one breaks hearts.' : `Red ball, ${n}. Heartbreaker, that.`, `Red ball: ${n}.`); return; }
    say(WORDS[n] || SPARE[n % SPARE.length].replace('{n}', n), `Ball ${i + 1}: ${n}.`);
  }
  inputs.forEach((inp, i) => {
    inp.addEventListener('input', () => {
      inp.value = inp.value.replace(/\D/g, '').slice(0, 2);
      if (inp.value === '') inp.parentNode.classList.remove('inked', 'placed');
      validate(); renderRibbons();
      if (inp.value.length === 2 || Number(inp.value) > 6 || (i === 5 && Number(inp.value) > 2)) { react(i); if (!problem(i) && i < 5) inputs[i + 1].focus(); }
    });
    inp.addEventListener('change', () => react(i));
  });
  function fillTicket(nums) { inputs.forEach((inp, i) => { inp.value = pad2(nums[i]); inp.dataset.said = inp.value; inkIn(inp); }); validate(); renderRibbons(); }
  $('sample').addEventListener('click', () => { fillTicket(SAMPLE); say("Seven, fourteen, twenty-two, thirty-one, thirty-eight and a red nine. Classic line-up. Inked. Hit [Let's dig](next).", "Sample ticket entered. Press [Let's dig](next)."); nextBtn.focus(); });

  // ---------- Ticket scanner (camera + Tesseract OCR, all in the browser) ----------
  // Tesseract (~2 MB plus language data) is only fetched when someone opens the camera.
  const TESSERACT_SRC = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  let scanner = null, scanBusy = false, tessLoad = null;
  const scanStatus = msg => { $('scanStatus').textContent = msg; };
  function loadTesseract() {
    if (typeof Tesseract !== 'undefined') return Promise.resolve();
    if (!tessLoad) tessLoad = new Promise((res, rej) => {
      const el = document.createElement('script'); el.src = TESSERACT_SRC; el.async = true;
      el.onload = res; el.onerror = () => { tessLoad = null; rej(new Error('Could not load the text reader.')); };
      document.head.appendChild(el);
    });
    return tessLoad;
  }
  const CAMERA_MSG = { PERMISSION_DENIED: 'Camera access was refused. Type the numbers in instead.', NO_CAMERA: 'No camera found. Type the numbers in instead.',
    CAMERA_IN_USE: 'The camera is busy in another app. Type the numbers in instead.' };
  async function openScanner() {
    if (typeof WebcamScanner === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      say("No camera on this desk. You'll have to read me the numbers.", 'Scanning is not available in this browser. Type the numbers in.'); return;
    }
    $('scanner').hidden = false; $('scan').setAttribute('aria-expanded', 'true');
    if (!scanner) { scanner = new WebcamScanner(); scanner.videoElement = $('scanVideo'); scanner.canvasElement = $('scanCanvas'); }
    scanStatus('Opening the camera…');
    try {
      await scanner.startCamera();
      scanStatus('Hold the ticket flat and steady in good light, then press Read the ticket.');
      say("Hold it up to the lantern. Steady. Then press Read the ticket and I'll squint at it.", 'Camera on. Hold your ticket steady, then press Read the ticket.');
      $('scanGo').focus({ preventScroll: true });
    } catch (e) {
      scanStatus(CAMERA_MSG[e.message] || 'The camera would not start. Type the numbers in instead.');
    }
  }
  function closeScanner() {
    if (scanner) scanner.stopCamera();
    $('scanner').hidden = true; $('scan').setAttribute('aria-expanded', 'false'); scanStatus('');
  }
  async function readTicketImage() {
    if (!scanner || scanBusy) return;
    scanBusy = true; $('scanGo').disabled = true;
    try {
      scanStatus('Fetching the reading glasses…');
      await loadTesseract();
      scanStatus('Reading the ticket… (the first read takes a few seconds)');
      const found = await scanner.scanFrame();
      if (found && found.whiteBalls && found.whiteBalls.length === 5 && !LedgerReading.ticketError(found.whiteBalls, found.powerball)) {
        fillTicket([...found.whiteBalls, found.powerball]);
        closeScanner();
        say("Squinted at your ticket by candlelight and copied it in. Check the hand got it right, then dig.", 'Ticket read. Check the numbers, then press [Let\'s dig](next).');
        nextBtn.focus({ preventScroll: true });
      } else {
        scanStatus("Couldn't make out six numbers. Move closer, avoid glare, and try again, or type them in.");
      }
    } catch (e) {
      scanStatus((e && e.message ? e.message + ' ' : '') + 'Type the numbers in instead.');
    } finally { scanBusy = false; $('scanGo').disabled = false; }
  }
  $('scan').addEventListener('click', () => { if ($('scanner').hidden) openScanner(); else closeScanner(); });
  $('scanGo').addEventListener('click', readTicketImage);
  $('scanStop').addEventListener('click', () => { closeScanner(); $('scan').focus(); });
  $('scanFlip').addEventListener('click', () => { if (scanner) scanner.switchCamera().catch(() => scanStatus('Could not switch camera.')); });

  // ---------- The reading for this ticket ----------
  function readTicket() { const v = inputs.map(inp => Number(inp.value)); return { whites: v.slice(0, 5), pb: v[5] }; }
  function currentKey() { if (!ticketOK()) return null; const t = readTicket(); return LedgerReading.ticketKey(t.whites, t.pb); }
  // Build (or keep) the reading. A different ticket wipes the old answers and cards: they belonged to other numbers.
  function ensureReading() {
    const t = readTicket(), key = LedgerReading.ticketKey(t.whites, t.pb);
    if (READING && READING.key === key) return;
    const idx = fortuneIdx(t.whites, t.pb);
    READING = LedgerReading.buildReading(t.whites, t.pb, DRAWINGS, DECK, idx === null ? null : FORTUNES.get(idx));
    ROUNDS = READING.rounds; setCards(READING);
    rounds = [null, null, null]; cards = { guess: null, dealt: 0 }; furthest = 1; hist = hist.filter(i => i <= 1);
    renderScore();
    if (idx !== null && !FORTUNES.has(idx)) loadFortune(idx).then(f => {
      // Swap in Tomba's spread if this ticket is still on screen and no card has been guessed yet
      if (!f || !READING || READING.key !== key || cards.guess !== null) return;
      setCards(LedgerReading.buildReading(t.whites, t.pb, DRAWINGS, DECK, f));
    });
  }
  function setCards(R) { CARDS = R.cards; GUESSES = R.guesses; GUESS_LINE = R.guessLines; GUESS_ANSWER = R.guessAnswer; }
  // ---------- Prepopulated fortunes (config.json poolSize + fortunes/NNN.json) ----------
  // If config.json or a fortune file can't be fetched, the cards fall back to a seeded spread.
  let POOL = null;
  const FORTUNES = new Map();
  const fortuneIdx = (whites, pb) => (POOL ? LedgerReading.fortuneIndex(whites, pb, POOL) : null);
  function loadFortune(idx) {
    return fetch(LedgerReading.fortuneFile(idx))
      .then(r => (r.ok ? r.json() : null))
      .then(f => { if (f) FORTUNES.set(idx, f); return f; })
      .catch(() => null);
  }
  fetch('config.json').then(r => (r.ok ? r.json() : null)).then(c => {
    if (c && Number.isInteger(c.poolSize) && c.poolSize > 0) POOL = c.poolSize;
  }).catch(() => {});
  function renderStone() {
    const R = READING, S = R.stone, hits = new Set(S.balls.filter(b => b.hit).map(b => b.n));
    $('stoneBalls').innerHTML = ballsHTML(R.whites, R.pb, hits, S.pbHit);
    $('stoneBalls').setAttribute('aria-label', ticketLabel(R.whites, R.pb) + (hits.size || S.pbHit ? '. Highlighted: your closest call' : ''));
    $('epitaph').textContent = S.epitaph;
    $('dates').textContent = S.dates;
    $('plateCap').textContent = hits.size || S.pbHit ? 'Engraved for the register. Mustard balls: your closest call.' : 'Engraved for the register. Not one ball ever matched.';
    $('stoneNote').textContent = S.mnote;
  }
  function renderShare() {
    const R = READING;
    $('shareBalls').innerHTML = ballsHTML(R.whites, R.pb);
    $('shareBalls').setAttribute('aria-label', ticketLabel(R.whites, R.pb));
    $('shareFate').textContent = fateLine() + ' ' + R.stone.closest;
    // The whole reading: thumbnail, card, and Tomba's line (or the card's meaning if no fortune loaded)
    $('shareCards').innerHTML = CARDS.map(c => `<li><img src="${c.img}" alt="" width="44" height="73"><div><b>${c.pos.toUpperCase()} · ${esc(c.name.toUpperCase())}</b><span>${esc(cardText(c))}</span></div></li>`).join('');
    $('shareBy').textContent = byTomba() ? '— read by Tomba, Reader of the Cards' : '';
    $('shareBy').hidden = !byTomba();
    // Social links and the image are ready before the player taps, so the share sheet opens straight away
    const url = pageUrl(), text = shareText(false);
    $('shareX').href = 'https://x.com/intent/post?text=' + encodeURIComponent(text) + (url ? '&url=' + encodeURIComponent(url) : '');
    $('shareWa').href = 'https://wa.me/?text=' + encodeURIComponent(text + (url ? ' ' + url : ''));
    $('shareFb').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url || 'https://kvarnik.github.io/lotto-graveyard/');
    prepareImage();
  }
  const cardText = c => c.reading || c.meaning;
  const byTomba = () => CARDS.length === 3 && CARDS.every(c => c.reading);
  const fateLine = () => {
    const S = READING.stone, N = fmtN(READING.N);
    if (S.jackpot) return `Hit the jackpot once in ${N} drawings.`;
    return S.prize ? `No jackpot in ${N} drawings.` : `Never won a prize in ${N} drawings.`;
  };
  const pageUrl = () => (/^https?:/.test(location.protocol) ? location.origin + location.pathname.replace(/index\.html$/, '') : '');
  // ---------- Share image (js/share-image.js) ----------
  let shareImg = null;   // { key, promise: Promise<Blob>, url: objectURL }
  function prepareImage() {
    if (typeof ShareImage === 'undefined') return null;
    const score = roundPts() + bonusPt(), key = READING.key + '|' + score + '|' + CARDS.map(c => c.name + (c.reading ? '*' : '')).join(',');
    if (shareImg && shareImg.key === key) return shareImg.promise;
    if (shareImg && shareImg.url) URL.revokeObjectURL(shareImg.url);
    const R = READING, entry = { key, url: null };
    entry.promise = ShareImage.render({
      score, whites: R.whites, pb: R.pb, fate: fateLine(), closest: R.stone.closest, url: pageUrl(), byTomba: byTomba(),
      cards: CARDS.map(c => ({ pos: c.pos, name: c.name, img: c.img, text: cardText(c) }))
    }).then(blob => {
      if (shareImg === entry) { entry.url = URL.createObjectURL(blob); $('shareImg').href = entry.url; }
      return blob;
    });
    entry.promise.catch(() => {});
    shareImg = entry;
    $('shareImg').removeAttribute('href');
    return entry.promise;
  }

  // ---------- Historical drawings (static JSON, cached by DataLoader) ----------
  function dataNote() {
    const el = $('ticketStatus');
    el.hidden = !!DRAWINGS && !dataError;
    el.classList.toggle('err', !!dataError);
    el.textContent = dataError ? "Couldn't fetch the register of past drawings. Check your connection and reload the page." : 'Fetching the register of past drawings…';
  }
  function loadDrawings() {
    const st = $('dataStatus');
    new DataLoader().loadHistoricalData().then(d => {
      if (!d || !Array.isArray(d.drawings) || !d.drawings.length) throw new Error('empty');
      DRAWINGS = d.drawings;
      const dates = DRAWINGS.map(x => x.drawDate).sort();
      const fmtD = x => new Date(x + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
      st.textContent = `The register holds ${fmtN(DRAWINGS.length)} lottery drawings, ${fmtD(dates[0])} to ${fmtD(dates[dates.length - 1])}.`;
    }).catch(() => {
      dataError = true; st.classList.add('err');
      st.textContent = "Couldn't fetch the register of past drawings. Check your connection and reload the page.";
    }).then(() => { dataNote(); if (STEPS[step].id === 'ticket') validate(); renderRibbons(); });
  }

  // ---------- The candle (10s timer) ----------
  function setBurn(f) { root.style.setProperty('--burn', f.toFixed(2)); }
  function setCandle(state) { candle.classList.remove('paused', 'snuffed', 'out'); if (state) candle.classList.add(state); }
  function attr(id, o) { const el = $(id); for (const k in o) el.setAttribute(k, o[k]); }
  function drawCandle() {
    const f = left / LIMIT, top = 104 - 74 * f, used = 1 - f, s = Math.ceil(left / 1000);
    attr('cBody', { y: top, height: 128 - top });
    attr('cShade', { y: top + 1, height: 126 - top });
    attr('cRim', { cy: top });
    attr('drip1', { y: top - 1, height: 6 + used * 30 });
    attr('drip2', { y: top - 1, height: 5 + used * 18 });
    attr('drip3', { y: top, height: 3 + used * 10 });
    attr('pool', { rx: 13 + used * 16 });
    attr('flameG', { transform: `translate(0 ${top})` });
    attr('glow', { r: 22 + 16 * f });
    $('secs').textContent = s;
    $('fuse').setAttribute('aria-valuenow', s); $('fuse').setAttribute('aria-valuetext', `${s} seconds left`);
    setBurn(.15 + .85 * f);
  }
  function startFuse() {
    left = LIMIT; paused = false;
    $('fuseRow').hidden = false; $('pause').hidden = false;
    $('pause').setAttribute('aria-pressed', 'false'); $('pause').textContent = '❚❚ PAUSE';
    setCandle(null); drawCandle();
    clearInterval(fuseTimer); fuseTimer = setInterval(tick, 100);
  }
  function stopFuse() { clearInterval(fuseTimer); fuseTimer = null; }
  function tick() { if (paused) return; left = Math.max(0, left - 100); drawCandle(); if (left === 0) pick(-1); }
  $('pause').addEventListener('click', () => {
    paused = !paused;
    setCandle(paused ? 'paused' : null);
    $('pause').setAttribute('aria-pressed', String(paused));
    $('pause').textContent = paused ? '▶ RESUME' : '❚❚ PAUSE';
  });

  // ---------- Rounds ----------
  function curRound() { return STEPS[step].round; }
  const entry = (i, val, sub) => `<button class="ans" type="button" data-i="${i}"><span class="letter" aria-hidden="true">${'ABCD'[i]}</span><span class="word"><span class="val">${val}</span>${sub ? `<small>${sub}</small>` : ''}${ULINE}${STRIKE}</span><span class="tag" hidden></span></button>`;
  function renderRound(r) {
    const R = ROUNDS[r], st = rounds[r];
    $('kicker').textContent = `ROUND ${ROMAN[r]} OF III · 10 SECONDS OF CANDLE · PAUSE ANY TIME`;
    $('answers').setAttribute('aria-label', unmark(R.plain).replace(/^Round \d of 3: /, ''));
    $('answers').className = 'answers';
    $('answers').innerHTML = R.opts.map((o, i) => entry(i, o[0], o[1])).join('');
    $('keys').textContent = `Keys A–${'ABCD'[R.opts.length - 1]} work too.`;
    $('reveal').hidden = true; $('fuseRow').hidden = true; $('keys').hidden = true;
    if (st) { $('answers').hidden = false; $('waiting').hidden = true; markAnswered(r, false); speakReaction(r); return; }
    $('answers').hidden = true; $('waiting').hidden = quiet || reduced;
    const ask = r === 0 ? READING.dig + R.ask : R.ask;
    const askP = r === 0 ? READING.digP + R.plain : R.plain;
    say(ask, askP, () => {
      if (curRound() !== r || rounds[r]) return;
      $('waiting').hidden = true; $('answers').hidden = false; $('keys').hidden = false;
      if (!quiet) startFuse();
      $('answers').querySelector('.ans').focus({ preventScroll: true });
    });
  }
  function pick(i) {
    const r = curRound();
    if (r === undefined || rounds[r] || $('answers').hidden || covered || i >= ROUNDS[r].opts.length) return;
    stopFuse();
    rounds[r] = { pick: i };
    setCandle(i === -1 ? 'out' : 'snuffed');
    if (i === -1) setBurn(.05);
    renderScore(); markAnswered(r, true); speakReaction(r);
  }
  function kindOf(r) { const p = rounds[r].pick; return p === -1 ? 'time' : p === ROUNDS[r].answer ? 'right' : 'wrong'; }
  function markAnswered(r, fresh) {
    const R = ROUNDS[r], p = rounds[r].pick;
    $('pause').hidden = true; $('keys').hidden = true;
    if (!fresh) $('answers').classList.add('still');
    [...$('answers').children].forEach((b, i) => {
      b.disabled = true;
      const tag = b.querySelector('.tag');
      if (i === p) b.classList.add('picked');
      if (i === R.answer) {
        b.classList.add('correct'); b.insertAdjacentHTML('beforeend', SEAL);
        tag.hidden = false; tag.textContent = i === p ? '✓ your entry · verified by the dead' : '✓ verified by the dead';
      } else if (i === p) { b.classList.add('struck'); tag.hidden = false; tag.textContent = '✗ your entry, struck out'; }
    });
  }
  function speakReaction(r) {
    const R = ROUNDS[r], kind = kindOf(r), p = rounds[r].pick;
    nextBtn.hidden = true;
    say(R[kind](p), R[kind + 'P'](p), () => { if (curRound() === r) showReveal(r, kind); });
  }
  function showReveal(r, kind) {
    const R = ROUNDS[r];
    $('verdict').className = 'verdict ' + kind;
    $('verdict').textContent = { right: '+1 SHOVEL!', wrong: 'NO SHOVEL', time: 'CANDLE OUT!' }[kind];
    $('fact').textContent = R.fact;
    $('bars').innerHTML = R.bars.map(([l, n]) =>
      `<li class="bar ${l === R.star ? 'star' : ''}"><span>${l}</span><span class="track"><span class="fill" data-w="${Math.max(2, n / R.max * 100)}"></span></span><span class="n">${n.toLocaleString('en-US')}</span></li>`).join('');
    const note = $('note'); note.textContent = R.note; note.classList.remove('fresh'); void note.offsetWidth; note.classList.add('fresh');
    $('reveal').hidden = false;
    setTimeout(() => document.querySelectorAll('#bars .fill').forEach(f => { f.style.width = f.dataset.w + '%'; }), 30);
    showNext(r < 2 ? 'Turn the page →' : 'Carve the stone →');
    nextBtn.focus({ preventScroll: true });
  }

  // ---------- Bonus round: the tucked cards ----------
  // Tomba hosts the whole bonus round: the guess, her reaction, and each card's reading
  function renderCards(pulledIdx) {
    const g = cards.guess;
    $('guess').className = 'answers' + (g !== null && pulledIdx !== 'fresh' ? ' still' : '');
    $('guess').innerHTML = GUESSES.map((name, i) => entry(i, name, '')).join('');
    [...$('guess').children].forEach((b, i) => { if (g !== null) { b.disabled = true; if (i === g) { b.classList.add('picked'); const t = b.querySelector('.tag'); t.hidden = false; t.textContent = 'your guess for the Present'; } } });
    if (g === null) {
      $('dealWrap').hidden = true; $('guess').hidden = true; $('cardWait').hidden = quiet || reduced;
      say("Come closer, my friend. I am Tomba, I read the cards. Your numbers always draw same three: past, present, future. They hide in the book. *Which one of these is your PRESENT?* Guess right, Mort gives you shovel.",
        'Bonus round (1 shovel): *Which one of these is your PRESENT?*',
        () => { if (STEPS[step].id !== 'cards' || cards.guess !== null) return; $('cardWait').hidden = true; $('guess').hidden = false; $('guess').querySelector('.ans').focus({ preventScroll: true });  }, 'tomba');
      return;
    }
    $('cardWait').hidden = true; $('guess').hidden = false; $('dealWrap').hidden = false;
    $('yourGuess').textContent = `Your guess for the Present: ${GUESSES[g]}.` + (cards.dealt >= 2 ? (g === GUESS_ANSWER ? ' Correct: +1 shovel.' : ' No shovel this time.') : '');
    $('deal').innerHTML = CARDS.map((c, i) => {
      const face = i < cards.dealt, now = i === cards.dealt;
      const label = face ? `${c.pos}: ${c.name}` : now ? `Pull the ${c.pos} card out by its ribbon` : `${c.pos} card, still tucked in`;
      return `<div class="card"><p class="lbl">${c.pos.toUpperCase()}</p><div class="slot ${face ? 'pulled' : 'tucked'}${now ? ' now' : ''}${i === pulledIdx ? ' fresh' : ''}"><button class="pull" type="button" data-c="${i}" ${now ? '' : 'disabled'} aria-label="${label}"><span class="tab" aria-hidden="true">${now ? 'PULL' : ''}</span><span class="mat"><img src="${face ? c.img : BACK}" alt="${face ? c.name + ' tarot card' : ''}"></span></button><span class="pocket" aria-hidden="true"></span></div><p class="name">${face ? c.name : now ? 'Pull the ribbon' : 'Tucked in'}</p></div>`;
    }).join('');
    if (cards.dealt === 3) showNext('To the torn page →'); else nextBtn.hidden = true;
  }
  function chooseGuess(g) {
    if (cards.guess !== null || $('guess').hidden || covered) return;
    cards.guess = g;
    renderCards('fresh');
    say(GUESS_LINE[g], `Your guess: ${GUESSES[g]}. Pull each card out by its ribbon.`, null, 'tomba');
    $('deal').querySelector('.now .pull').focus({ preventScroll: true });
  }
  $('guess').addEventListener('click', e => { const b = e.target.closest('.ans'); if (b && !b.disabled) chooseGuess(Number(b.dataset.i)); });
  $('deal').addEventListener('click', e => {
    const b = e.target.closest('button.pull');
    if (!b || b.disabled || covered || Number(b.dataset.c) !== cards.dealt) return;
    const i = cards.dealt;
    cards.dealt += 1;
    renderCards(i); renderScore();
    say(CARDS[i].host(cards.guess), CARDS[i].plain(cards.guess), null, 'tomba');
    ($('deal').querySelector('.now .pull') || nextBtn).focus({ preventScroll: true });
  });
  function speakDealt() {
    const g = cards.guess;
    if (cards.dealt === 0) say(GUESS_LINE[g], `Your guess: ${GUESSES[g]}. Pull each card out by its ribbon.`, null, 'tomba');
    else { const c = CARDS[cards.dealt - 1]; say(c.host(g), c.plain(g), null, 'tomba'); }
  }

  // ---------- Stone & share ----------
  const BONUS_LINK = '[Go to Bonus Round](next)';
  function stoneLine(s) {
    const N = fmtN(READING.N);
    if (READING.stone.jackpot) return [ "Nil shovels, but your numbers hit a jackpot once, so I'd say you're ahead. Engraved it on the plate anyway.",
      'One shovel. And a jackpot in the register. Engraved it all on the plate and tipped it in.',
      'Two shovels out of three, and a jackpot in the past. Engraved on the plate. In gold, nearly.',
      "Three shovels and a jackpot. Most decorated grave in the yard. Engraved it myself." ][s] + ' ' + BONUS_LINK;
    return [ `Nil shovels. Don't fret, the balls got nil jackpots in ${N} goes, so you're level. Had it engraved on the plate anyway.`,
      `One shovel. More than your balls managed in ${N} drawings. Engraved it on the plate and tipped it in.`,
      'Two shovels out of three. Respectable dig. Engraved on the plate so the balls can see it.',
      "Three shovels. You know these balls better than they know themselves. Engraved it myself. Spelling's mostly right." ][s] + ' ' + BONUS_LINK;
  }
  function shareText(withUrl = true) {
    const R = READING, fate = R.stone.jackpot ? `hit the jackpot once in ${fmtN(R.N)} drawings` : `no jackpot in ${fmtN(R.N)} drawings`;
    const url = withUrl && pageUrl() ? ' · ' + pageUrl() : '';
    return `#KiroweenHackathon26 LottoGraveyard - I buried my numbers & took the quizshow: ${R.whites.map(pad2).join('·')} +${pad2(R.pb)} · I got ${roundPts() + bonusPt()}/4 shovels · ${fate} · Cards: ${CARDS.map(c => c.name).join(', ')}${url}`;
  }

  // ---------- Mort's lantern: a hazy spotlight on the focus ----------
  // L is in viewport coordinates. paint() also hands the spread its local copy for the haze on the paper.
  const L = { x: innerWidth / 2, y: innerHeight * .4, r: 360 };
  function paint() {
    root.style.setProperty('--lx', L.x.toFixed(1) + 'px'); root.style.setProperty('--ly', L.y.toFixed(1) + 'px');
    root.style.setProperty('--lr', Math.max(0, L.r).toFixed(1) + 'px');
    const s = stageEl.getBoundingClientRect();
    stageEl.style.setProperty('--hx', (L.x - s.left).toFixed(1) + 'px'); stageEl.style.setProperty('--hy', (L.y - s.top).toFixed(1) + 'px');
  }
  let tw = null;
  function glide(to, dur) {   // rAF tween; a timeout jumps to the end state if frames stop (background tabs)
    if (tw) { cancelAnimationFrame(tw.raf); clearTimeout(tw.timer); tw = null; }
    if (reduced || !dur) { Object.assign(L, to); paint(); return; }
    const from = { ...L }, t0 = performance.now(), me = {};
    const end = () => { if (tw !== me) return; cancelAnimationFrame(me.raf); clearTimeout(me.timer); tw = null; Object.assign(L, to); paint(); };
    me.timer = setTimeout(end, dur + 150); tw = me;
    const frame = now => {
      if (tw !== me) return;
      const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3;
      for (const p in to) L[p] = from[p] + (to[p] - from[p]) * e;
      paint();
      if (k >= 1) end(); else me.raf = requestAnimationFrame(frame);
    };
    me.raf = requestAnimationFrame(frame);
  }
  let hoverEl = null, lightRaf = 0, litEl = null, lampLit = true;
  const visible = el => el && el.isConnected && el.getClientRects().length > 0 && !el.closest('[hidden]');
  const litOf = el => (el && el.closest && el.closest('.field')) || el;   // a number box lights as a whole (box + skull)
  function guideEl() {
    const s = STEPS[step];
    if (sayTimer || pending) return bubble;
    if (s.id === 'ticket') {
      const bad = inputs.find((x, i) => problem(i)); if (bad) return bad.parentNode;
      const empty = inputs.find(x => x.value === ''); if (empty) return empty.parentNode;
    }
    if (s.round !== undefined && !rounds[s.round]) return $('answers').hidden ? bubble : $('answers');
    if (s.id === 'cards') {
      if (cards.guess === null) return $('guess').hidden ? bubble : $('guess');
      const now = $('deal').querySelector('.now .mat'); if (now) return now;
    }
    if (s.id === 'share') return $('copy');
    return nextBtn.hidden ? bubble : nextBtn;
  }
  function lightTarget() {
    if (visible(hoverEl)) return hoverEl;
    const a = document.activeElement;
    if (a && a !== document.body && visible(a) && !(a === bubble && !sayTimer) && !a.disabled) return a.closest('.pull') ? a.querySelector('.mat') : litOf(a);
    return guideEl();
  }
  function setLit(t) { if (litEl === t) return; if (litEl) litEl.classList.remove('in-light'); if (t) t.classList.add('in-light'); litEl = t; }
  function light(instant) {
    if (lightRaf) return;
    lightRaf = requestAnimationFrame(() => {
      lightRaf = 0;
      if (!lampLit) return;
      const t = lightTarget();
      if (!visible(t)) return;
      setLit(t);
      const isField = t.classList.contains('field');
      const r = (isField ? t.querySelector('input') : t).getBoundingClientRect();
      // a tight, hazy spotlight on a single number box; a wider pool on bigger targets
      const rad = isField ? (isDesk.matches ? 170 : 130) : Math.min(460, Math.max(r.width, r.height) * .7 + 110);
      glide({ x: r.left + r.width / 2, y: r.top + r.height / 2, r: rad }, instant === true ? 0 : 420);
    });
  }
  const isDesk = matchMedia('(min-width: 960px)');
  function lampOut() {   // the light drops while the page changes: the whole desk takes the same faint shade
    lampLit = false; mort.classList.add('unlit'); setLit(null);
    glide({ r: 0 }, 200);
  }
  function lampOn() {   // relight at Mort's lantern, then glide over and settle on the first action
    lampLit = true; mort.classList.remove('unlit');
    const g = mort.querySelector('.lglass').getBoundingClientRect();
    if (g.width && g.bottom > 0 && g.top < innerHeight) glide({ x: g.left + g.width / 2, y: g.top + g.height / 2, r: 90 }, 0);
    light();
  }
  document.addEventListener('focusin', () => { hoverEl = null; light(); });
  document.addEventListener('focusout', () => setTimeout(light, 0));
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const t = e.target.closest('button:not(:disabled), input, .entry');
    if (t) { const h = t.closest('.pull') ? t.querySelector('.mat') : litOf(t); if (h !== hoverEl) { hoverEl = h; light(); } }
  });
  document.addEventListener('pointerout', e => {
    if (e.pointerType !== 'mouse' || !hoverEl) return;
    if (!e.relatedTarget || !hoverEl.contains(e.relatedTarget)) { hoverEl = null; light(); }
  });
  addEventListener('scroll', () => light(true), { passive: true });
  addEventListener('resize', () => light(true));
  if ('ResizeObserver' in window) new ResizeObserver(() => light(true)).observe(stageEl);

  // ---------- The Inkwell: wash out, write in ----------
  // rAF animation with a timeout safety net (background tabs, throttled frames): always reaches its end state
  function anim(dur, frame, done) {
    let t0 = null, over = false;
    const end = () => { if (over) return; over = true; frame(1); done(); };
    const safety = setTimeout(end, dur + 250);
    const tick = now => { if (over) return; if (t0 === null) t0 = now; const k = Math.min(1, (now - t0) / dur); frame(k); if (k < 1) requestAnimationFrame(tick); else { clearTimeout(safety); end(); } };
    requestAnimationFrame(tick);
  }
  const easeIn = k => k * k, easeInOut = k => (k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
  const taskEl = $('task');
  const pen = document.createElement('div');
  pen.className = 'pen'; pen.setAttribute('aria-hidden', 'true'); pageR.appendChild(pen);
  // Presses during a change are dropped: a double-click turns exactly one page, and changes never stack.
  function request(fn) { if (tx) return; fn(); }
  function clearTask() {
    taskEl.style.opacity = ''; taskEl.style.filter = ''; taskEl.style.transform = '';
    taskEl.style.clipPath = ''; taskEl.style.webkitClipPath = '';
    pen.className = 'pen';
  }
  function endTx() {
    tx = null; covered = false; taskEl.inert = false; clearTask();
    lampOn();
  }
  function scrollIntoBook() {
    const top = bubble.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight * .6) scrollTo(0, Math.max(0, $('pips').getBoundingClientRect().top + scrollY - 10));
  }
  function turnTo(to, push) {
    to = Math.max(0, Math.min(LAST, to));
    if (to === step) { go(to, push); return; }
    const fwd = to > step;   // ribbon jumps take their direction from where they land
    tx = { swapped: false }; covered = true; taskEl.inert = true;
    lampOut();
    const swap = () => { go(to, push); scrollIntoBook(); tx.swapped = true; covered = false; taskEl.inert = false; };
    if (reduced) {   // instant change, 150ms fade in
      swap(); taskEl.style.opacity = '0';
      anim(150, k => { taskEl.style.opacity = k.toFixed(3); }, endTx);
      return;
    }
    const dx = fwd ? -1 : 1;
    // 1 · wash out (260ms): the old page runs like wet ink, bleeding down and back against the direction of travel
    anim(260, k => {
      const e = easeIn(k);
      taskEl.style.opacity = (1 - e).toFixed(3);
      taskEl.style.filter = `blur(${(e * 2.5).toFixed(2)}px)`;
      taskEl.style.transform = `translate(${(dx * 18 * e).toFixed(1)}px, ${(12 * e).toFixed(1)}px)`;
    }, () => {
      swap();
      taskEl.style.filter = ''; taskEl.style.transform = '';
      // 2 · write in (440ms): the unseen hand writes the new page in behind a wet-ink edge,
      //     left to right going forward, right to left going back
      const w = taskEl.offsetWidth, left0 = taskEl.offsetLeft;
      pen.className = 'pen on' + (fwd ? '' : ' back');
      pen.style.top = taskEl.offsetTop + 'px'; pen.style.height = taskEl.offsetHeight + 'px';
      anim(440, k => {
        const e = easeInOut(k), edge = (fwd ? e : 1 - e) * w;
        const clip = fwd ? `inset(-8px ${(w - edge).toFixed(1)}px -8px -8px)` : `inset(-8px -8px -8px ${edge.toFixed(1)}px)`;
        taskEl.style.clipPath = clip; taskEl.style.webkitClipPath = clip;
        taskEl.style.opacity = Math.min(1, k * 5).toFixed(3);
        pen.style.left = (left0 + edge - (fwd ? 56 : 0)).toFixed(1) + 'px';
        pen.style.opacity = (k < .8 ? 1 : (1 - k) / .2).toFixed(3);
      }, endTx);
    });
  }
  // ---------- Steps ----------
  function showNext(label) { nextBtn.hidden = false; nextBtn.disabled = false; nextBtn.inert = false; nextBtn.textContent = label; }
  function go(to, push) {
    to = Math.max(0, Math.min(LAST, to));
    const moved = to !== step;
    if (STEPS[step].id === 'ticket' && to > step) ensureReading();
    if (STEPS[step].id === 'ticket' && to !== step && scanner) closeScanner();
    if (push && to !== step) hist.push(step);
    step = to; furthest = Math.max(furthest, step);
    const s = STEPS[step];
    stopFuse(); setCandle(null); paused = false; setBurn(.5);
    document.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== s.panel; });
    $('folio').textContent = `f. ${ROMAN[step]} · ${s.title}`;
    renderRibbons();
    backBtn.disabled = hist.length === 0;
    if (step === LAST) { nextBtn.hidden = true; nextBtn.disabled = true; nextBtn.inert = true; }
    else if (s.next) showNext(s.next);
    else nextBtn.hidden = true;
    if (booted) bubble.focus({ preventScroll: true });
    if (booted && moved) $('stepLive').textContent = `Page ${step + 1} of 8: ${s.title}.`;

    if (s.id === 'hello') say("Evening, and welcome to Mort's Quiz Night! I'm Mort. I dig the graves round here and keep the register. Tonight's contestants: your lottery numbers. Pull up a headstone, make yourself comfortable, and [enter your numbers](next)",
      "Mort's Quiz Night: [enter your lottery numbers](next), then answer 3 questions about how they did in every drawing since 2015.");
    else if (s.id === 'ticket') {
      validate();
      say("Five white balls, 1 to 69. Then the red one, 1 to 26. Your hand writes them in, I comment.", "Enter five white balls (1–69) and a red ball (1–26), then press [Let's dig](next).");
      if (booted) (inputs.find(i => i.value === '') || nextBtn).focus({ preventScroll: true });
    }
    else if (s.round !== undefined) renderRound(s.round);
    else if (s.id === 'stone') { renderStone(); $('carved').textContent = `SHOVELS: ${roundPts()}/3`; say(stoneLine(roundPts()), `Your tombstone. Score so far: ${roundPts()}/3 shovels. ${BONUS_LINK}`); }
    else if (s.id === 'cards') { renderCards(); if (cards.guess !== null) speakDealt(); }
    else if (s.id === 'share') {
      const t = roundPts() + bonusPt();
      $('shareBig').textContent = `I got ${t}/4 shovels`;
      renderShare();
      $('shareText').textContent = shareText();
      $('copy').textContent = 'Copy share text';
      $('copyImg').textContent = 'Copy image';
      say(`${t} out of 4 shovels. That's the show. Tore the page out for you. Show someone. Leave the ticket shop out of it.`, `Final score: ${t}/4 shovels. Share your page.`);
    }
    light();
  }

  nextBtn.addEventListener('click', () => request(() => {
    if (step >= LAST || nextBtn.hidden || nextBtn.disabled) return;
    if (STEPS[step].id === 'ticket') {
      if (!DRAWINGS || !validate()) return;
      mort.classList.remove('digging'); void mort.getBBox(); mort.classList.add('digging');
    }
    turnTo(step + 1, true, nextBtn);
  }));
  backBtn.addEventListener('click', () => request(() => { if (hist.length) turnTo(hist.pop(), false, backBtn); }));
  $('answers').addEventListener('click', e => { const b = e.target.closest('.ans'); if (b && !b.disabled) pick(Number(b.dataset.i)); });
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    if (e.target.closest && e.target.closest('input, textarea')) return;
    if (covered) return;
    const idx = 'abcd'.indexOf(e.key.toLowerCase());
    if (idx < 0) return;
    const s = STEPS[step];
    if (s.round !== undefined && !$('answers').hidden && !rounds[s.round]) { e.preventDefault(); pick(idx); }
    else if (s.id === 'cards' && !$('guess').hidden && cards.guess === null && idx < 3) { e.preventDefault(); chooseGuess(idx); }
  });
  $('chatter').addEventListener('click', e => {
    quiet = !quiet;
    e.currentTarget.setAttribute('aria-pressed', String(quiet));
    document.body.classList.toggle('quiet', quiet);
    go(step, false);
  });
  $('copy').addEventListener('click', () => {
    const t = shareText();
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(
      () => { $('copyStatus').textContent = 'Share text copied.'; $('copy').textContent = 'Copied ✓'; say('Copied. Go on, show someone the grave.', 'Share text copied.'); },
      () => { $('copyStatus').textContent = 'Copy failed. Select the share text above instead.'; $('copy').textContent = 'Copy failed'; say("Didn't take. The text's right there above the button, select it the old way.", 'Copy failed. Select the share text instead.'); });
  });
  // Copy image: puts the torn-page PNG on the clipboard so a desktop player can paste it into the X,
  // Facebook or WhatsApp Web composer, which the link-only intents can't carry. The ClipboardItem gets
  // the render promise rather than the finished blob, so Safari still counts the write as part of the
  // click. Hidden where the browser can't write images to the clipboard.
  const canCopyImg = typeof ShareImage !== 'undefined' && window.isSecureContext && typeof ClipboardItem !== 'undefined'
    && !!(navigator.clipboard && navigator.clipboard.write)
    && (typeof ClipboardItem.supports !== 'function' || ClipboardItem.supports('image/png'));
  $('copyImg').hidden = !canCopyImg;
  $('copyImg').addEventListener('click', () => {
    if (!READING) return;
    const ok = () => { $('copyStatus').textContent = 'Image copied. Paste it into your post.'; $('copyImg').textContent = 'Copied ✓'; say("Picture's on your clipboard. Open X, Facebook or WhatsApp and paste it in the post.", 'Image copied. Paste it into your X, Facebook or WhatsApp post.'); };
    const failed = () => { $('copyStatus').textContent = 'Copy failed. Use Download image instead.'; $('copyImg').textContent = 'Copy failed'; say("Clipboard wouldn't take the picture. Use Download image and attach it by hand.", 'Copying the image failed. Use Download image and attach the file to your post.'); };
    const p = prepareImage();
    if (!p) return failed();
    try { navigator.clipboard.write([new ClipboardItem({ 'image/png': p })]).then(ok, failed); }
    catch (e) { failed(); }
  });
  // Share: the phone's share sheet with the torn-page image where it can take files, the text and link
  // where it can't. Without a share sheet (most desktop browsers) the X / Facebook / WhatsApp / Download
  // row below does the job, so point the player there.
  $('shareBtn').addEventListener('click', async () => {
    if (!READING) return;
    const title = 'RIP my numbers · Lotto Graveyard', text = shareText(false), url = pageUrl();
    const done = () => { $('copyStatus').textContent = 'Shared.'; say('Sent. Go on, let them see the grave.', 'Shared.'); };
    const noSheet = () => { $('copyStatus').textContent = 'Use the buttons below to post it.'; say('No share sheet on this desk. Use the buttons underneath, or download the picture.', 'Sharing is not available here. Use the X, Facebook, WhatsApp or Download image buttons.'); $('shareX').focus(); };
    if (!navigator.share) return noSheet();
    let data = { title, text, url: url || undefined };
    try {
      const p = prepareImage(), blob = p && await p;
      const file = blob && new File([blob], 'lotto-graveyard.png', { type: 'image/png' });
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) data = { title, text: text + (url ? ' ' + url : ''), files: [file] };
    } catch (e) { /* share the text and link instead */ }
    try { await navigator.share(data); done(); }
    catch (e) {
      if (e.name === 'AbortError') return;
      // Some browsers refuse files (or a late call) with NotAllowedError: retry once with text and link only
      if (data.files) { try { await navigator.share({ title, text, url: url || undefined }); return done(); } catch (e2) { if (e2.name === 'AbortError') return; } }
      noSheet();
    }
  });
  $('again').addEventListener('click', () => request(() => {
    if (STEPS[step].id !== 'share') return;
    inputs.forEach(i => { i.value = ''; delete i.dataset.said; i.setAttribute('aria-invalid', 'false'); i.parentNode.classList.remove('inked', 'placed'); });
    errorsEl.textContent = ''; lastErr = '';
    rounds = [null, null, null]; cards = { guess: null, dealt: 0 }; hist = []; furthest = 0; READING = null;
    closeScanner(); renderScore(); turnTo(0, false, $('again'));
  }));

  renderScore();
  dataNote();
  loadDrawings();
  go(0, false);
  booted = true;
})();
