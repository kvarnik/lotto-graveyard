#!/usr/bin/env node
/**
 * Fortune pool tool for Tomba's prepopulated tarot readings (Tarotmancer power).
 *
 * Files:
 *   config.json           { "poolSize": 5 }  (1-1000)
 *   fortunes/NNN.json     one 3-card reading each, NNN = 000 .. poolSize-1
 *
 * Commands (run from anywhere; paths are relative to the repo root):
 *   node scripts/fortunes.js deal [--force]     delete every fortune, then deal poolSize new spreads with blank readings
 *   node scripts/fortunes.js redeal <id>...     deal new cards for the given fortunes and blank their readings
 *   node scripts/fortunes.js todo               list fortunes whose readings are still blank
 *   node scripts/fortunes.js check              validate the whole pool; exits 1 on any problem
 *   node scripts/fortunes.js commit [message]   check, then commit only fortunes/ and config.json
 *   node scripts/fortunes.js history            list past commits of the pool
 *   node scripts/fortunes.js restore <commit>   put fortunes/ and config.json back as they were at <commit> (not committed)
 *
 * Rules checked: 3 different cards from the 78-card deck, in Past/Present/Future order, at least one
 * Major Arcana, every reading filled in, and 50 words or fewer across the three readings.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'fortunes');
const CONFIG = path.join(ROOT, 'config.json');
const POSITIONS = ['Past', 'Present', 'Future'];
const MAX_WORDS = 50, MAX_POOL = 1000;
const DECK = new Function(fs.readFileSync(path.join(ROOT, 'js/tarot-deck.js'), 'utf8') + '; return TAROT_DECK;')();
const BY_NAME = new Map(DECK.map(c => [c.name, c]));

const fileName = i => String(i).padStart(3, '0') + '.json';
const fail = msg => { console.error('Error: ' + msg); process.exit(1); };
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
const wordCount = s => (String(s).match(/[A-Za-z0-9\u00C0-\u024F]+(?:['’-][A-Za-z0-9\u00C0-\u024F]+)*/g) || []).length;

function poolSize() {
    let c;
    try { c = JSON.parse(fs.readFileSync(CONFIG, 'utf8')); } catch (e) { fail('config.json is missing or not valid JSON.'); }
    if (!Number.isInteger(c.poolSize) || c.poolSize < 1 || c.poolSize > MAX_POOL) fail(`config.json poolSize must be a whole number from 1 to ${MAX_POOL}.`);
    return c.poolSize;
}
const existing = () => (fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort() : []);

// Three different random cards, at least one of them Major Arcana
function dealSpread() {
    for (;;) {
        const picked = new Set();
        while (picked.size < 3) picked.add(DECK[crypto.randomInt(DECK.length)]);
        const cards = [...picked];
        if (cards.some(c => c.arcana === 'major')) return cards;
    }
}
function writeFortune(id, cards) {
    const f = { id, cards: cards.map((c, i) => ({ position: POSITIONS[i], card: c.name, reading: '' })) };
    fs.writeFileSync(path.join(DIR, fileName(id)), JSON.stringify(f, null, 2) + '\n');
}
function uncommitted() {
    try { return git('status', '--porcelain', '--', 'fortunes').trim(); } catch (e) { return ''; }
}

/** Returns { problems: [...], blank: [ids], total } for the whole pool. */
function inspect() {
    const n = poolSize(), problems = [], blank = [];
    const want = new Set(Array.from({ length: n }, (_, i) => fileName(i)));
    const have = existing();
    have.filter(f => !want.has(f)).forEach(f => problems.push(`${f}: not part of a pool of ${n} (expected 000-${fileName(n - 1).slice(0, 3)}).`));
    [...want].filter(f => !have.includes(f)).forEach(f => problems.push(`${f}: missing.`));
    const spreads = new Map();
    for (const f of have.filter(x => want.has(x))) {
        const id = Number(f.slice(0, 3));
        let data;
        try { data = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) { problems.push(`${f}: not valid JSON (${e.message}).`); continue; }
        const p = msg => problems.push(`${f}: ${msg}`);
        if (data.id !== id) p(`"id" is ${JSON.stringify(data.id)}, should be ${id}.`);
        if (!Array.isArray(data.cards) || data.cards.length !== 3) { p('needs exactly 3 cards.'); continue; }
        const names = data.cards.map(c => c && c.card);
        data.cards.forEach((c, i) => {
            if (!c || c.position !== POSITIONS[i]) p(`card ${i + 1} position should be "${POSITIONS[i]}".`);
            if (!c || !BY_NAME.has(c.card)) p(`unknown card ${JSON.stringify(c && c.card)}.`);
        });
        if (new Set(names).size !== 3) p('the three cards must all be different.');
        if (!names.some(nm => BY_NAME.get(nm) && BY_NAME.get(nm).arcana === 'major')) p('needs at least one Major Arcana card.');
        const readings = data.cards.map(c => (c && typeof c.reading === 'string' ? c.reading.trim() : ''));
        if (readings.some(r => !r)) blank.push(id);
        else {
            const w = readings.reduce((s, r) => s + wordCount(r), 0);
            if (w > MAX_WORDS) p(`${w} words; the limit is ${MAX_WORDS}.`);
        }
        const key = names.join('|');
        if (spreads.has(key)) p(`same spread as ${spreads.get(key)}.`); else spreads.set(key, f);
    }
    return { problems, blank, total: n };
}

const [cmd, ...args] = process.argv.slice(2);
switch (cmd) {
    case 'deal': {
        const n = poolSize();
        const dirty = uncommitted();
        if (dirty && !args.includes('--force')) fail('fortunes/ has uncommitted changes. Commit them first, or run "deal --force" to throw them away.\n' + dirty);
        fs.mkdirSync(DIR, { recursive: true });
        existing().forEach(f => fs.unlinkSync(path.join(DIR, f)));
        const seen = new Set();
        for (let i = 0; i < n; i++) {
            let cards;
            do { cards = dealSpread(); } while (seen.has(cards.map(c => c.name).join('|')));
            seen.add(cards.map(c => c.name).join('|'));
            writeFortune(i, cards);
        }
        console.log(`Dealt ${n} new spreads into fortunes/ (000-${fileName(n - 1).slice(0, 3)}). Readings are blank: fill them in, then run "check".`);
        break;
    }
    case 'redeal': {
        const n = poolSize();
        const ids = args.map(Number);
        if (!ids.length || ids.some(i => !Number.isInteger(i) || i < 0 || i >= n)) fail(`give one or more fortune ids from 0 to ${n - 1}.`);
        fs.mkdirSync(DIR, { recursive: true });
        ids.forEach(i => writeFortune(i, dealSpread()));
        console.log(`Dealt new cards for ${ids.map(fileName).join(', ')}. Readings are blank.`);
        break;
    }
    case 'todo': {
        const { blank, total } = inspect();
        console.log(blank.length ? `${blank.length} of ${total} still blank: ${blank.join(' ')}` : `All ${total} readings are filled in.`);
        break;
    }
    case 'check': case 'commit': {
        const { problems, blank, total } = inspect();
        blank.forEach(id => problems.push(`${fileName(id)}: reading is blank.`));
        if (problems.length) { console.error(problems.join('\n') + `\n\n${problems.length} problem(s) in a pool of ${total}.`); process.exit(1); }
        if (cmd === 'check') { console.log(`OK: ${total} fortunes, all valid.`); break; }
        git('add', '-A', '--', 'fortunes', 'config.json');
        const staged = git('diff', '--cached', '--name-only', '--', 'fortunes', 'config.json').trim();
        if (!staged) { console.log('Nothing to commit: the pool matches the last commit.'); break; }
        const msg = 'fortunes: ' + (args.join(' ') || `regenerate pool of ${total}`);
        git('commit', '-q', '-m', msg, '--', 'fortunes', 'config.json');
        console.log(`Committed "${msg}" as ${git('rev-parse', '--short', 'HEAD').trim()}. Not pushed.`);
        break;
    }
    case 'history': {
        const log = git('log', '--format=%h  %ad  %s', '--date=short', '--', 'fortunes', 'config.json').trim();
        console.log(log || 'No commits of fortunes/ yet.');
        break;
    }
    case 'restore': {
        const ref = args[0];
        if (!ref) fail('give a commit from "history".');
        try { git('rev-parse', '--verify', '--quiet', ref + '^{commit}'); } catch (e) { fail(`"${ref}" is not a commit.`); }
        const dirty = uncommitted();
        if (dirty && !args.includes('--force')) fail('fortunes/ has uncommitted changes. Commit them first, or add --force to throw them away.\n' + dirty);
        try { git('cat-file', '-e', `${ref}:fortunes`); } catch (e) { fail(`${ref} has no fortunes/ folder.`); }
        existing().forEach(f => fs.unlinkSync(path.join(DIR, f)));
        git('checkout', ref, '--', 'fortunes', 'config.json');
        console.log(`Restored fortunes/ and config.json from ${ref}. Run "commit restore ${ref}" to keep it.`);
        break;
    }
    default:
        console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].replace(/^#!.*\n\/\*\*?/, '').replace(/^ \* ?/gm, ''));
        process.exit(cmd ? 1 : 0);
}
