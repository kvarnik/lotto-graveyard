#!/usr/bin/env node
/**
 * Checks that Mort's Quiz Night works for every possible number, using only the static data file.
 * Run: node tests/ledger-reading.test.js
 *
 * Coverage:
 * - every white ball 1-69 in every slot position and every Powerball 1-26
 * - edge tickets (lowest, highest), tickets built from real drawings (jackpot, match 5, 4+PB, ...)
 * - synthetic data that forces the tie fallbacks and the "never matched anything" path
 * - 20,000 random tickets
 * For each ticket it checks every round, every pick (including time-out), the stone, the cards and
 * the guess, and that no text contains undefined / NaN / null.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { buildReading, ticketError, ticketKey, rngFrom } = require('../js/ledger-reading.js');

const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/historical-data.json'), 'utf8'));
const deckSrc = fs.readFileSync(path.join(ROOT, 'js/tarot-deck.js'), 'utf8');
const TAROT_DECK = new Function(deckSrc + '; return TAROT_DECK;')();
assert.strictEqual(TAROT_DECK.length, 78, 'deck has 78 cards');
TAROT_DECK.forEach(c => assert.ok(fs.existsSync(path.join(ROOT, c.imageUrl)), 'image exists: ' + c.imageUrl));

const BAD = /undefined|NaN|null|\[object/;
function text(s, where) {
    assert.strictEqual(typeof s, 'string', where + ' is a string');
    assert.ok(s.trim().length > 0, where + ' is not empty');
    assert.ok(!BAD.test(s), where + ' has no undefined/NaN: ' + s);
}

let checked = 0;
function check(whites, pb, drawings = data.drawings) {
    const R = buildReading(whites, pb, drawings, TAROT_DECK);
    const sorted = whites.slice().sort((a, b) => a - b);
    assert.deepStrictEqual(R.whites, sorted);
    text(R.dig, 'dig'); text(R.digP, 'digP');
    R.rounds.forEach((q, r) => {
        const w = `round ${r + 1} of ${whites}+${pb}`;
        text(q.ask, w + ' ask'); text(q.plain, w + ' plain'); text(q.fact, w + ' fact'); text(q.note, w + ' note');
        assert.ok(q.opts.length >= 3 && q.opts.length <= 4, w + ' has 3-4 options, got ' + q.opts.length);
        const labels = q.opts.map(o => o[0]);
        assert.strictEqual(new Set(labels).size, labels.length, w + ' options distinct: ' + labels);
        assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.opts.length, w + ' answer index valid');
        q.opts.forEach((o, i) => { text(o[0], w + ' opt'); if (i !== q.answer) { text(q.wrong(i), w + ' wrong ' + i); text(q.wrongP(i), w + ' wrongP ' + i); } });
        text(q.right(), w + ' right'); text(q.rightP(), w + ' rightP'); text(q.time(), w + ' time'); text(q.timeP(), w + ' timeP');
        assert.ok(q.bars.length >= 2, w + ' bars');
        q.bars.forEach(([l, n]) => { text(l, w + ' bar label'); assert.ok(Number.isFinite(n) && n >= 0, w + ' bar value'); });
        assert.ok(q.max >= 1 && q.bars.every(b => b[1] <= q.max), w + ' bar max covers values');
        assert.ok(q.bars.some(b => b[0] === q.star) || q.star === 'each', w + ' star bar exists');
    });
    // Answers are actually true
    const yearCut = Date.parse(R.latest) - 365 * 86400000;
    const year = drawings.filter(d => Date.parse(d.drawDate) > yearCut);
    const pbCount = year.filter(d => d.powerball === pb).length;
    assert.strictEqual(Number(R.rounds[1].opts[R.rounds[1].answer][0]), pbCount, 'round 2 answer is the real Powerball count');
    const bestW = Math.max(...drawings.map(d => d.whiteBalls.filter(b => whites.includes(b)).length));
    assert.strictEqual(Number(R.rounds[2].opts[R.rounds[2].answer][0]), bestW, 'round 3 answer is the real best match');
    const q1 = R.rounds[0];
    if (q1.star !== 'each') {
        const cnt = b => year.filter(d => d.whiteBalls.includes(b)).length;
        const cs = q1.opts.map(o => cnt(Number(o[0])));
        const target = cs[q1.answer];
        const most = /MOST/.test(q1.ask);
        cs.forEach((c, i) => { if (i !== q1.answer) assert.ok(most ? c < target : c > target, 'round 1 answer is unique and correct'); });
    }
    // Stone
    text(R.stone.epitaph, 'epitaph'); text(R.stone.dates, 'dates'); text(R.stone.mnote, 'mnote'); text(R.stone.closest, 'closest');
    assert.strictEqual(R.stone.balls.length, 5);
    // Cards
    assert.strictEqual(R.cards.length, 3);
    assert.strictEqual(new Set(R.cards.map(c => c.name)).size, 3, 'three different cards');
    R.cards.forEach(c => { assert.ok(fs.existsSync(path.join(ROOT, c.img)), 'card image exists'); [0, 1, 2].forEach(g => { text(c.host(g), 'card host'); text(c.plain(g), 'card plain'); }); });
    assert.strictEqual(R.guesses.length, 3);
    assert.strictEqual(new Set(R.guesses).size, 3, 'guesses distinct');
    assert.strictEqual(R.guesses[R.guessAnswer], R.cards[1].name, 'the Present card is one of the guesses');
    R.guesses.forEach(g => assert.ok(g !== R.cards[0].name && g !== R.cards[2].name || g === R.cards[1].name, 'decoys are not the Past/Future cards'));
    R.guessLines.forEach(l => text(l, 'guess line'));
    // Same ticket in another order gives the same reading
    const R2 = buildReading(whites.slice().reverse(), pb, drawings, TAROT_DECK);
    assert.deepStrictEqual(R2.cards.map(c => c.name), R.cards.map(c => c.name), 'order-independent cards');
    assert.deepStrictEqual(R2.rounds.map(q => q.opts), R.rounds.map(q => q.opts), 'order-independent rounds');
    checked++;
    return R;
}

// Simple seeded RNG so the run is repeatable
const rnd = rngFrom('ledger-reading-test');
function randomTicket(must) {
    const set = new Set(must ? [must] : []);
    while (set.size < 5) set.add(1 + Math.floor(rnd() * 69));
    return [...set];
}

// 1. Validation
assert.strictEqual(ticketError([1, 2, 3, 4, 5], 1), null);
assert.ok(ticketError([1, 2, 3, 4, 4], 1));
assert.ok(ticketError([0, 2, 3, 4, 5], 1));
assert.ok(ticketError([1, 2, 3, 4, 70], 1));
assert.ok(ticketError([1, 2, 3, 4, 5], 27));
assert.ok(ticketError([1, 2, 3, 4, 5], 0));
assert.throws(() => buildReading([1, 2, 3, 4, 4], 1, data.drawings, TAROT_DECK));

// 2. Every white ball in every slot, every Powerball
for (let n = 1; n <= 69; n++) for (let slot = 0; slot < 5; slot++) {
    const t = randomTicket(n); const i = t.indexOf(n); [t[i], t[slot]] = [t[slot], t[i]];
    check(t, 1 + ((n + slot) % 26));
}
for (let pb = 1; pb <= 26; pb++) check(randomTicket(), pb);

// 3. Edge tickets
check([1, 2, 3, 4, 5], 1); check([65, 66, 67, 68, 69], 26); check([7, 14, 22, 31, 38], 9);
// Built from real drawings: jackpot, match 5, 4 + PB, 3, ...
const d0 = data.drawings.find(d => d.powerball <= 26);
const jack = check(d0.whiteBalls, d0.powerball);
assert.ok(jack.stone.jackpot, 'a real winning combination is recognised as a jackpot');
assert.ok(/JACKPOT/.test(jack.stone.dates) && !/NO JACKPOT/.test(jack.stone.dates));
const m5 = check(d0.whiteBalls, d0.powerball === 26 ? 25 : d0.powerball + 1);
assert.strictEqual(Number(m5.rounds[2].opts[m5.rounds[2].answer][0]), 5);
const four = d0.whiteBalls.slice(0, 4); let extra = 1; while (four.includes(extra) || d0.whiteBalls.includes(extra)) extra++;
check([...four, extra], d0.powerball);

// 4. Synthetic data: forced ties, never-matched, Powerball never drawn
const fake = [];
for (let i = 0; i < 40; i++) {
    const day = new Date(Date.UTC(2026, 0, 1) + i * 3 * 86400000).toISOString().slice(0, 10);
    fake.push({ drawDate: day, whiteBalls: i % 2 ? [1, 2, 3, 4, 5] : [60, 61, 62, 63, 64], powerball: 20 });
}
const tieAll = check([1, 2, 3, 4, 5], 7, fake);          // all five tied, PB never drawn
assert.strictEqual(tieAll.rounds[0].star, 'each', 'all-tied falls back to the numeric question');
assert.strictEqual(Number(tieAll.rounds[1].opts[tieAll.rounds[1].answer][0]), 0);
const nothing = check([10, 20, 30, 40, 50], 7, fake);    // never matched anything
assert.ok(/Never matched a thing/.test(nothing.stone.epitaph));
assert.strictEqual(nothing.stone.prize, false, 'no matches means no prize');
assert.strictEqual(check([1, 2, 30, 40, 50], 3, fake).stone.prize, false, '2 white balls, no Powerball, pays nothing');
assert.strictEqual(check([1, 2, 3, 60, 61], 7, fake).stone.prize, true, '3 white balls pays a prize');
assert.strictEqual(check([10, 20, 30, 40, 50], 20, fake).stone.prize, true, 'the Powerball alone pays a prize');
check([10, 20, 30, 40, 50], 20, fake);                    // only ever the Powerball
check([1, 2, 3, 60, 61], 20, fake);                       // 3-vs-2 tie split
check([1, 2, 60, 61, 62], 3, fake);
check([1, 2, 3, 4, 60], 3, fake);                         // 4 tied at top: switches to LEAST

// 5. Random tickets + spread variety
const spreads = new Set();
const RANDOM = 20000;
for (let i = 0; i < RANDOM; i++) {
    const t = randomTicket(), pb = 1 + Math.floor(rnd() * 26);
    const R = check(t, pb);
    spreads.add(R.cards.map(c => c.name).join('|'));
}
// Changing any single number should (almost always) change the spread
let changed = 0, trials = 0;
for (let i = 0; i < 2000; i++) {
    const t = randomTicket(), pb = 1 + Math.floor(rnd() * 26);
    const a = buildReading(t, pb, data.drawings, TAROT_DECK).cards.map(c => c.name).join('|');
    const t2 = t.slice(); let n = t2[0]; do { n = 1 + Math.floor(rnd() * 69); } while (t2.includes(n)); t2[0] = n;
    const b = buildReading(t2, pb, data.drawings, TAROT_DECK).cards.map(c => c.name).join('|');
    const c = buildReading(t, pb === 26 ? 1 : pb + 1, data.drawings, TAROT_DECK).cards.map(x => x.name).join('|');
    trials += 2; if (a !== b) changed++; if (a !== c) changed++;
}
assert.ok(spreads.size / RANDOM > 0.95, `random tickets get varied spreads (${spreads.size}/${RANDOM} distinct)`);
assert.ok(changed / trials > 0.99, `changing one number changes the spread (${changed}/${trials})`);
assert.strictEqual(ticketKey([5, 4, 3, 2, 1], 9), ticketKey([1, 2, 3, 4, 5], 9));
// 6. Prepopulated fortunes: config.json poolSize picks fortunes/NNN.json deterministically
const { fortuneIndex, fortuneFile } = require('../js/ledger-reading.js');
const POOL = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8')).poolSize;
const used = new Set();
for (let i = 0; i < 5000; i++) {
    const t = randomTicket(), pb = 1 + Math.floor(rnd() * 26);
    const idx = fortuneIndex(t, pb, POOL);
    assert.ok(Number.isInteger(idx) && idx >= 0 && idx < POOL, 'fortune index in range');
    assert.strictEqual(fortuneIndex(t.slice().reverse(), pb, POOL), idx, 'fortune index is order-independent');
    used.add(idx);
    if (i < 300) {
        const f = JSON.parse(fs.readFileSync(path.join(ROOT, fortuneFile(idx)), 'utf8'));
        const R = buildReading(t, pb, data.drawings, TAROT_DECK, f);
        assert.deepStrictEqual(R.cards.map(c => c.name), f.cards.map(c => c.card), 'cards come from the fortune file');
        R.cards.forEach((c, k) => { assert.ok(c.host(0).includes(f.cards[k].reading), 'host line is the Tarotmancer reading'); text(c.plain(0), 'fortune plain'); });
        assert.strictEqual(R.guesses[R.guessAnswer], R.cards[1].name, 'Present card is one of the guesses');
        assert.strictEqual(new Set(R.guesses).size, 3, 'fortune guesses distinct');
    }
}
assert.strictEqual(used.size, POOL, `every fortune in the pool of ${POOL} gets used`);
assert.throws(() => fortuneIndex([1, 2, 3, 4, 5], 1, 0));

console.log(`OK: ${checked} tickets checked. ${spreads.size} distinct spreads in ${RANDOM} random tickets; one-number changes altered the spread ${changed}/${trials} times.`);
