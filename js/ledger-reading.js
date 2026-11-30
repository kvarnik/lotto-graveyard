/**
 * Ledger Reading
 * Builds everything Mort's Quiz Night shows for one ticket, from the historical drawings alone:
 * the three quiz rounds (questions, options, answers, Mort's lines), the tombstone, and the
 * tarot spread with its bonus-round guess. Pure functions, no DOM, so it runs in the browser
 * and in Node (see tests/ledger-reading.test.js).
 *
 * Deterministic: the same ticket always gets the same reading, whatever order the white balls
 * were typed in. The tarot spread is seeded from the sorted white balls + Powerball.
 */
(function (root) {
    'use strict';

    const DAY = 86400000;
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
        'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

    // ---------- small helpers ----------
    const pad = n => String(n).padStart(2, '0');
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    const fmt = n => n.toLocaleString('en-US');
    function words(n) {
        if (n < 20) return ONES[n];
        if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
        return fmt(n);
    }
    const times = n => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
    const timesN = n => (n === 1 ? '1 time' : `${n} times`);
    const whitesWord = n => (n === 1 ? 'white' : 'whites');
    function list(arr) {
        if (arr.length <= 1) return arr.join('');
        return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
    }
    function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }
    function dateShort(s) { const [y, m, d] = s.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; }
    function dateLong(s) { const [y, m, d] = s.split('-').map(Number); return `${d} ${MONTHS_LONG[m - 1]} ${y}`; }
    function monthYear(s) { const [y, m] = s.split('-').map(Number); return `${MONTHS_LONG[m - 1]} ${y}`; }

    // Seeded RNG: cyrb53-style string hash feeding mulberry32
    function hash(str) {
        let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
        for (let i = 0; i < str.length; i++) {
            const ch = str.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return (h1 ^ h2) >>> 0;
    }
    function rngFrom(str) {
        let a = hash(str);
        return function () {
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function shuffle(arr, rng) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    /** Validate a ticket. Returns an error string, or null if valid. */
    function ticketError(whites, pb) {
        if (!Array.isArray(whites) || whites.length !== 5) return 'Exactly 5 white balls are required.';
        if (whites.some(n => !Number.isInteger(n) || n < 1 || n > 69)) return 'White balls must be whole numbers from 1 to 69.';
        if (new Set(whites).size !== 5) return 'White balls must all be different.';
        if (!Number.isInteger(pb) || pb < 1 || pb > 26) return 'The Powerball must be a whole number from 1 to 26.';
        return null;
    }
    const ticketKey = (whites, pb) => whites.slice().sort((a, b) => a - b).join('-') + '|' + pb;

    /**
     * Pick 3 distractors for a numeric answer v, from a pool of plausible values.
     * Options end up distinct and sorted; spacing of 2+ from each other where the pool allows.
     */
    function numericOptions(v, pool, rng, lo, hi) {
        const cands = shuffle([...new Set(pool.map(Math.round))].filter(x => x >= lo && x <= hi && x !== v), rng);
        const picked = [v];
        for (const gap of [2, 1]) {
            for (const x of cands) {
                if (picked.length === 4) break;
                if (!picked.includes(x) && picked.every(y => Math.abs(x - y) >= gap)) picked.push(x);
            }
        }
        // Pool too small (only possible near the bounds): fill with the nearest free values
        for (let d = 1; picked.length < 4 && d <= hi - lo; d++) {
            for (const x of [v + d, v - d]) if (picked.length < 4 && x >= lo && x <= hi && !picked.includes(x)) picked.push(x);
        }
        return picked.sort((a, b) => a - b);
    }

    // ---------- Tarot ----------
    const MEANINGS = {
        'The Fool': 'a leap into the unknown', 'The Magician': 'skill and willpower, making things happen',
        'The High Priestess': 'intuition and secrets, the quiet voice', 'The Empress': 'abundance, comfort and growth',
        'The Emperor': 'order, structure and a firm hand', 'The Hierophant': 'tradition, doing it by the book',
        'The Lovers': 'a choice of the heart', 'The Chariot': 'drive, pushing ahead against the odds',
        'Strength': 'quiet courage and patience', 'The Hermit': 'solitude, looking inward',
        'Wheel of Fortune': 'luck turning, the great cycle of chance', 'Justice': 'fairness, cause and effect',
        'The Hanged Man': 'a pause, seeing things from a new angle', 'Death': 'an ending and a change',
        'Temperance': 'balance and moderation', 'The Devil': 'temptation, habits that hold on',
        'The Tower': 'sudden upheaval', 'The Star': 'hope and renewal', 'The Moon': 'illusion and uncertainty',
        'The Sun': 'joy, warmth and success', 'Judgement': 'a reckoning, a fresh calling', 'The World': 'completion, a cycle closing',
        'Ace of Wands': 'a spark of inspiration', 'Two of Wands': 'planning, looking ahead', 'Three of Wands': 'expansion, waiting for your ships',
        'Four of Wands': 'celebration and home', 'Five of Wands': 'conflict and competition', 'Six of Wands': 'victory and recognition',
        'Seven of Wands': 'standing your ground', 'Eight of Wands': 'swift movement, news on the way', 'Nine of Wands': 'resilience, one last push',
        'Ten of Wands': 'carrying too much', 'Page of Wands': 'enthusiasm, a new idea', 'Knight of Wands': 'energy and impulsive action',
        'Queen of Wands': 'confidence and warmth', 'King of Wands': 'vision and leadership',
        'Ace of Cups': 'new feelings, an open heart', 'Two of Cups': 'partnership and connection', 'Three of Cups': 'friendship and celebration',
        'Four of Cups': 'apathy, offers going unnoticed', 'Five of Cups': 'regret over what was lost', 'Six of Cups': 'nostalgia, happy memories',
        'Seven of Cups': 'too many choices, daydreams', 'Eight of Cups': 'walking away', 'Nine of Cups': 'a wish granted, contentment',
        'Ten of Cups': 'happiness at home', 'Page of Cups': 'hope, curiosity, a new feeling', 'Knight of Cups': 'romance, following the heart',
        'Queen of Cups': 'compassion and calm', 'King of Cups': 'emotional balance',
        'Ace of Swords': 'clarity, a breakthrough', 'Two of Swords': 'a stalemate, a hard decision', 'Three of Swords': 'heartbreak',
        'Four of Swords': 'rest and recovery', 'Five of Swords': 'a hollow win', 'Six of Swords': 'moving on to calmer water',
        'Seven of Swords': 'sneakiness, getting away with it', 'Eight of Swords': 'feeling trapped', 'Nine of Swords': 'worry, sleepless nights',
        'Ten of Swords': 'rock bottom, a painful ending', 'Page of Swords': 'curiosity and sharp eyes', 'Knight of Swords': 'charging ahead',
        'Queen of Swords': 'clear thinking and honesty', 'King of Swords': 'authority and reason',
        'Ace of Pentacles': 'a new chance with money', 'Two of Pentacles': 'juggling, balancing priorities', 'Three of Pentacles': 'teamwork and craft',
        'Four of Pentacles': 'holding on tight to what you have', 'Five of Pentacles': 'hard times, feeling left out in the cold',
        'Six of Pentacles': 'generosity, give and take', 'Seven of Pentacles': 'patience, waiting for the harvest', 'Eight of Pentacles': 'diligence and practice',
        'Nine of Pentacles': 'self-sufficiency and comfort', 'Ten of Pentacles': 'wealth, legacy and family', 'Page of Pentacles': 'study, a new venture',
        'Knight of Pentacles': 'slow and steady work', 'Queen of Pentacles': 'practical care and comfort', 'King of Pentacles': 'security, keeping what you have'
    };
    const SPECIAL_QUIP = {
        'Death': 'It means endings and change, not doom. Mind you, we are at a funeral.',
        'The Tower': 'Everything falls down at once. Rather like your numbers on draw night.',
        'Wheel of Fortune': "The lottery's own card, and it still won't help.",
        'The Fool': 'Fresh starts. Very hopeful, for a cemetery.',
        'The Sun': "An optimist's card, in a graveyard. I like it.",
        'The Star': "Hope. You've clearly got plenty. You bought a ticket.",
        'Ten of Swords': 'Ten swords in the back. Even I wince, and I bury people.',
        'Nine of Cups': "The wish card. Wish for something the lottery can't pick.",
        'Three of Swords': "Heartbreak. I see you've met the Powerball.",
        'Five of Pentacles': 'Hard times in the snow. Put the ticket money in the coat fund.',
        'Ten of Pentacles': 'Family money. Not the kind that comes from scratch-offs.',
        'King of Pentacles': 'The cards say keep your coins in your pocket. For once I agree with the cards.'
    };
    const QUIPS = {
        Past: { major: 'A big card for a small ticket. That is where your numbers came from.',
            cups: 'That is the hope your numbers started with. The numbers let it down, not you.',
            wands: 'Your numbers set out full of ambition. Bless them.',
            swords: 'Rough start. Explains a lot about the results.',
            pentacles: 'Money on the mind from the start. Ironic, given the results.' },
        Present: { major: 'A heavy card for a light wallet.',
            cups: 'Feelings, at a funeral. Fitting.',
            wands: 'Still some fight in you, then. Not in your numbers, mind.',
            swords: 'Sharp edges. Mind the shovel.',
            pentacles: 'The coins are watching you. Watch them back.' },
        Future: { major: 'Big things ahead. Probably not from the lottery.',
            cups: "Something good for the heart. The ticket's not invited.",
            wands: 'Get up and do something. Preferably not buying another ticket.',
            swords: 'Bit of a storm coming. Bring a coat, skip the ticket shop.',
            pentacles: 'Steady money, if you keep it. The cards say keep your coins in your pocket.' }
    };
    const GUESS_SPECIAL = {
        'Death': 'Death. Bold call at a funeral.',
        'The Sun': 'The Sun. An optimist, in a graveyard. I like it.',
        'The Fool': 'The Fool. The card of fresh starts. Very hopeful for a cemetery.',
        'The Tower': 'The Tower. Expecting the worst. Sensible, round here.',
        'Wheel of Fortune': 'Wheel of Fortune. Of course you did. You play the lottery.'
    };
    const meaningOf = c => MEANINGS[c.name] || 'a message the cards keep to themselves';
    const groupOf = c => (c.arcana === 'major' ? 'major' : c.suit || 'major');

    function buildCards(whites, pb, deck) {
        const sorted = whites.slice().sort((a, b) => a - b);
        const rng = rngFrom('tarot:' + sorted.join(',') + '|' + pb);
        const shuffled = shuffle(deck, rng);
        const drawn = shuffled.slice(0, 3);
        const present = drawn[1];
        // Two decoys of the same kind as the Present card (major with major, minor with minor), never one of the drawn cards
        const same = shuffled.slice(3).filter(c => (c.arcana === 'major') === (present.arcana === 'major'));
        const guesses = shuffle([present, same[0], same[1]], rng).map(c => c.name);
        const answer = guesses.indexOf(present.name);
        const positions = ['Past', 'Present', 'Future'];
        const cards = drawn.map((c, i) => {
            const pos = positions[i], meaning = cap(meaningOf(c)) + '.';
            const quip = SPECIAL_QUIP[c.name] || QUIPS[pos][groupOf(c)];
            return {
                pos, name: c.name, img: c.imageUrl,
                host: g => {
                    if (pos !== 'Present') return `${pos}: ${c.name}. ${meaning} ${quip}`;
                    const lead = g === answer ? 'You called it! Bonus shovel.' : `Not ${guesses[g]}, sorry.`;
                    return `Present: ${c.name}. ${lead} ${meaning} ${quip}`;
                },
                plain: g => {
                    if (pos !== 'Present') return `${pos}: ${c.name}. ${meaning}`;
                    return `Present: ${c.name}. ${meaning} ` + (g === answer ? 'Correct guess: +1 shovel.' : `Your guess was ${guesses[g]}.`);
                }
            };
        });
        const guessLines = guesses.map(name => {
            const card = deck.find(c => c.name === name);
            const lead = GUESS_SPECIAL[name] || (card && card.arcana === 'major'
                ? `${name}. A big card to call. Let's see.` : `${name}. Very specific. I respect that. Let's see.`);
            return lead + ' Pull the first ribbon and the card comes out.';
        });
        return { cards, guesses, answer, guessLines };
    }

    // ---------- Statistics ----------
    function stats(whites, pb, drawings) {
        const latest = drawings.reduce((m, d) => (d.drawDate > m ? d.drawDate : m), drawings[0].drawDate);
        const earliest = drawings.reduce((m, d) => (d.drawDate < m ? d.drawDate : m), drawings[0].drawDate);
        // "Past year" = the 365 days up to the most recent drawing in the data, so it stays meaningful if the data is old
        const cutoff = parseDate(latest) - 365 * DAY;
        const year = drawings.filter(d => parseDate(d.drawDate) > cutoff);
        const wCount = {}; whites.forEach(b => { wCount[b] = 0; });
        let pbCount = 0;
        for (const d of year) {
            for (const b of whites) if (d.whiteBalls.includes(b)) wCount[b]++;
            if (d.powerball === pb) pbCount++;
        }
        const set = new Set(whites);
        const dist = [0, 0, 0, 0, 0, 0], distPb = [0, 0, 0, 0, 0, 0];
        let bestW = -1, best = null, pbNights = 0, lastPb = null;
        for (const d of drawings) {   // newest first in the data file; don't rely on it for "best"
            const w = d.whiteBalls.filter(b => set.has(b)).length, p = d.powerball === pb;
            dist[w]++; if (p) { distPb[w]++; pbNights++; if (!lastPb || d.drawDate > lastPb.drawDate) lastPb = d; }
            const better = !best || w > bestW || (w === bestW && p && !best.p) || (w === bestW && p === best.p && d.drawDate > best.d.drawDate);
            if (better) { bestW = w; best = { d, w, p }; }
        }
        return { latest, earliest, yearN: year.length, wCount, pbCount, dist, distPb, bestW, best, pbNights, lastPb, N: drawings.length };
    }

    // ---------- Round I: your white balls in the past year ----------
    function roundOne(whites, S, rng) {
        const N = S.yearN, avg = Math.round(N * 5 / 69);
        const counts = whites.map(b => S.wCount[b]);
        const hi = Math.max(...counts), lo = Math.min(...counts);
        const bars = whites.map(b => [pad(b), S.wCount[b]]);
        const barMax = Math.max(1, hi);
        const base = { bars, max: barMax, note: `Past year, ${fmt(N)} drawings. Average for any white ball is about ${avg}.` };

        const tryKind = kind => {
            const target = kind === 'most' ? hi : lo;
            const tops = whites.filter(b => S.wCount[b] === target), rest = whites.filter(b => S.wCount[b] !== target);
            if (tops.length > 3 || rest.length < 2 || hi === lo) return null;
            const star = tops[Math.floor(rng() * tops.length)];
            const opts = [star, ...shuffle(rest, rng).slice(0, 3)].sort((a, b) => a - b);
            const tied = tops.filter(b => b !== star);
            return { kind, star, c: target, opts, tied };
        };
        const q = tryKind('most') || tryKind('least');
        if (q) {
            const { kind, star, c, opts, tied } = q, S0 = pad(star), Wd = cap(words(star));
            const others = whites.filter(b => b !== star), odd = kind === 'most'
                ? others.reduce((m, b) => (S.wCount[b] < S.wCount[m] ? b : m), others[0])
                : others.reduce((m, b) => (S.wCount[b] > S.wCount[m] ? b : m), others[0]);
            const optLabel = i => pad(opts[i]);
            const cOf = i => S.wCount[opts[i]];
            const answer = opts.indexOf(star);
            const tieNote = tied.length ? ` ${list(tied.map(pad))} tied with ${S0}, so ${tied.length === 1 ? 'it was' : 'they were'} left off the list.` : '';
            const most = kind === 'most';
            return Object.assign(base, {
                ask: most ? 'Round one. Your five white balls had a whole year to show off. Which one turned up MOST in the past year?'
                    : 'Round one. Your five white balls had a whole year to show off. Which one turned up LEAST in the past year?',
                plain: `Round 1 of 3: Which of your white balls appeared ${most ? 'most' : 'least'} in the past year?`,
                opts: opts.map(b => [pad(b), '']), answer, star: S0,
                right: () => most
                    ? `${Wd}! Dead right. ${cap(timesN(c))} in ${fmt(N)} drawings. Most popular ball at the party, still went home with nothing.`
                    : `${Wd}! Spot on. ${c === 0 ? 'Not once' : 'Just ' + times(c)} in ${fmt(N)} drawings. Shy ball. Barely leaves the house.`,
                wrong: i => most
                    ? `Not ${optLabel(i)}, I'm afraid. ${optLabel(i)} turned up ${times(cOf(i))}. ${Wd} did ${c}. ${Wd} gets about. Never brings anything home, mind.`
                    : `Not ${optLabel(i)}. ${optLabel(i)} turned up ${times(cOf(i))}. ${Wd} only managed ${c === 0 ? 'nothing at all' : times(c)}. Stays in, that one.`,
                time: () => most
                    ? `Candle's out. It was ${words(star)}: ${timesN(c)}, and not one of them useful. Busy ball. Busy doing nothing.`
                    : `Candle's out. It was ${words(star)}: ${c === 0 ? 'not once' : 'just ' + times(c)} all year. Lazy ball.`,
                rightP: () => `Correct. Ball ${S0} appeared ${most ? 'most' : 'least'}, ${timesN(c)} in the past year (${fmt(N)} drawings).`,
                wrongP: i => `Not quite. ${optLabel(i)} appeared ${timesN(cOf(i))}; ${S0} appeared ${most ? 'most' : 'least'}, ${timesN(c)}.`,
                timeP: () => `Time's up. Ball ${S0} appeared ${most ? 'most' : 'least'}, ${timesN(c)} in ${fmt(N)} drawings.`,
                fact: most
                    ? `Ball ${S0}: ${c}× in ${fmt(N)} drawings. Ball ${pad(odd)} barely bothered: ${S.wCount[odd]}×.`
                    : `Ball ${S0}: ${c}× in ${fmt(N)} drawings. Ball ${pad(odd)} was the busy one: ${S.wCount[odd]}×.`,
                note: base.note + tieNote
            });
        }
        // All five tied (or near enough that no fair pick-one exists): ask for the shared count instead
        const v = hi;
        const opts = numericOptions(v, [0, avg, avg * 2, Math.round(avg / 2), v + 3, v - 3, v + 6, v - 6, 30], rng, 0, Math.max(30, v + 6));
        const answer = opts.indexOf(v), star = 'each';
        return Object.assign(base, {
            ask: "Round one. Your five white balls had a whole year to show off, and they finished dead level. How many times did EACH of them turn up in the past year?",
            plain: 'Round 1 of 3: Your white balls all appeared the same number of times in the past year. How many times each?',
            opts: opts.map(n => [String(n), n === 0 ? 'never' : n === 1 ? 'time' : 'times']), answer, star,
            right: () => `${cap(words(v))}! Dead right. ${cap(timesN(v))} each. Five balls, perfectly level, perfectly useless.`,
            wrong: i => `Not ${opts[i]}. ${cap(timesN(v))} each, all five of them. Synchronised failure.`,
            time: () => `Candle's out. ${cap(timesN(v))} each. They even lose in formation.`,
            rightP: () => `Correct. Each of your white balls appeared ${timesN(v)} in the past year (${fmt(N)} drawings).`,
            wrongP: i => `Not ${opts[i]}. Each white ball appeared ${timesN(v)} in the past year.`,
            timeP: () => `Time's up. Each white ball appeared ${timesN(v)} in the past year.`,
            fact: `All five white balls: ${v}× each in ${fmt(N)} drawings.`
        });
    }

    // ---------- Round II: the Powerball in the past year ----------
    function roundTwo(pb, S, rng) {
        const N = S.yearN, v = S.pbCount, avgF = N / 26, avg = Math.round(avgF), P = pad(pb);
        const opts = numericOptions(v, [0, avg, Math.round(avgF * 2), Math.round(avgF * 1.5), Math.round(avgF / 2), v + 3, v - 3, v + 5, v - 5, 26], rng, 0, Math.max(26, v + 5));
        const answer = opts.indexOf(v);
        const sub = n => (n === 0 ? 'never' : n === 1 ? 'time' : 'times');
        const vs = v === 0 ? 'never' : times(v);
        const par = v < avgF - 0.5 ? 'Yours came in under par.' : v > avgF + 0.5 ? 'Yours was busier than most.' : 'Yours was bang on average.';
        return {
            ask: `Round two. The red one. Powerball ${P}. How many times did it bother turning up in the past year?`,
            plain: `Round 2 of 3: How many times did Powerball ${P} appear in the past year?`,
            opts: opts.map(n => [String(n), sub(n)]), answer, star: `PB ${P}`,
            right: () => v === 0 ? 'Never! Spot on. Not once all year. That ball has taken a vow of absence.'
                : v < avgF ? `${cap(words(v))}! Spot on. The red ball clocked in ${v === 1 ? 'one day' : words(v) + ' days'} a year and called it a career.`
                    : `${cap(words(v))}! Spot on. Busy little red ball. Still never brought the jackpot with it.`,
            wrong: i => {
                const p = opts[i];
                if (p === 0) return `Not never. It did turn up: ${vs}. Lazy, not dead. Well. Lazy.`;
                if (v === 0) return `${cap(words(p))}? Generous. It never turned up. Not once. Not even to gloat.`;
                if (p > v) return `${cap(words(p))}? That's far too much credit for that ball. ${cap(words(v))}. It knows the odds are 1 in 26 and it's pacing itself.`;
                return `${cap(words(p))}? Not that lazy. It turned up ${vs}. Still useless, mind.`;
            },
            time: () => v === 0 ? "Candle's out. It never turned up. Not once all year." : `Candle's out. It was ${words(v)}. About as often as the red ball could be bothered.`,
            rightP: () => `Correct. Powerball ${P} appeared ${timesN(v)} in the past year.`,
            wrongP: i => `Not ${opts[i]}. Powerball ${P} appeared ${timesN(v)} in the past year.`,
            timeP: () => `Time's up. Powerball ${P} appeared ${timesN(v)} in the past year.`,
            fact: `Powerball ${P}: ${v}× in ${fmt(N)} drawings, against an average of about ${avg}.`,
            bars: [[`PB ${P}`, v], ['Average', avg]], max: Math.max(1, ...opts, avg),
            note: `${fmt(N)} drawings ÷ 26 Powerballs ≈ ${avg} each. ${par}`
        };
    }

    // ---------- Round III: best-ever match across all drawings ----------
    function bestNight(whites, pb, S) {
        const b = S.best, w = S.bestW;
        if (w === 0) {
            if (!S.lastPb) return { w, p: false, d: null, hits: [] };
            return { w, p: true, d: S.lastPb, hits: [] };
        }
        const hits = b.d.whiteBalls.filter(x => whites.includes(x)).sort((a, c) => a - c);
        return { w, p: b.p, d: b.d, hits };
    }
    function describeBest(B, pb) {
        const P = pad(pb);
        if (B.w === 0 && !B.d) return { short: 'nothing, ever', plain: 'no white balls and never the Powerball', long: 'Not one white ball and not even the red one. In every drawing. That takes talent.' };
        if (B.w === 0) return { short: 'just the Powerball', plain: `no white balls; Powerball ${P} only, last on ${dateShort(B.d.drawDate)}`,
            long: `Not one white ball, ever. Only the red one turned up for you, last on ${dateLong(B.d.drawDate)}.` };
        const hl = list(B.hits.map(pad)), when = dateLong(B.d.drawDate), whenS = dateShort(B.d.drawDate);
        const pbBit = B.p ? ' plus the red one' : '', pbPlain = B.p ? ' + Powerball' : '';
        const rest = 5 - B.w;
        const restBit = rest === 0 ? '' : rest === 1 ? ' The other ball slept through it.' : ` The other ${words(rest)} balls slept through it.`;
        return {
            short: `${B.w} ${whitesWord(B.w)}${B.p ? ' + PB' : ''}`,
            plain: `${B.w} white ${B.w === 1 ? 'ball' : 'balls'} (${B.hits.map(pad).join(', ')})${pbPlain} on ${whenS}`,
            long: B.w === 5 && B.p ? `All five and the red one, on ${when}. That's the jackpot. Why are you talking to a gravedigger?`
                : B.w === 5 ? `All five whites, on ${when}. No red one, but that's a million-dollar night. Hope somebody played it.`
                    : `${hl}${pbBit}, on ${when}.${restBit}`
        };
    }
    function roundThree(whites, pb, S, B, rng) {
        const w = B.w, D = describeBest(B, pb);
        const pool = [0, 1, 2, 3, 4, 5].filter(x => x !== w);
        // Keep "5" as a tempting wild answer most of the time
        const picks = pool.includes(5) && rng() < 0.75 ? [5, ...shuffle(pool.filter(x => x !== 5), rng).slice(0, 2)] : shuffle(pool, rng).slice(0, 3);
        const opts = [w, ...picks].sort((a, b) => a - b);
        const answer = opts.indexOf(w);
        const top = Math.max(3, w);
        const bars = [];
        for (let k = 0; k <= top; k++) bars.push([`${k} ${whitesWord(k)}`, S.dist[k]]);
        const nightsW = S.dist[w], nightsWPb = S.distPb[w];
        const nightsNote = w === 0 ? `${fmt(nightsW)} of them without a single white ball.`
            : `${nightsW === 1 ? 'Just the one night' : fmt(nightsW) + ' nights'} with ${w} ${whitesWord(w)}` +
            (nightsWPb === 0 ? ', and never with the Powerball. Typical.' : nightsWPb === nightsW ? (nightsW === 1 ? ', with the Powerball.' : ', all with the Powerball.') : `, ${nightsWPb} with the Powerball.`);
        const fact = B.d
            ? `${dateShort(B.d.drawDate)}: drawn ${B.d.whiteBalls.slice().sort((a, b) => a - b).map(pad).join(' · ')}, PB ${pad(B.d.powerball)}. ` +
              (B.w === 0 ? `You had only the ${pad(pb)}.` : `You had ${list(B.hits.map(pad))}${B.p ? ' and the ' + pad(pb) : ''}.`)
            : `${fmt(S.N)} drawings, and not a single number of yours. Not even the red one.`;
        return {
            ask: "Final round. Think back to your numbers' finest hour. Their best-ever match had how many white balls?",
            plain: 'Round 3 of 3: How many white balls were in your best-ever match?',
            opts: opts.map(n => [String(n), whitesWord(n)]), answer, star: `${w} ${whitesWord(w)}`,
            right: () => `${cap(words(w))}! ${w === 0 ? 'Sadly correct. ' : ''}${D.long}`,
            wrong: i => {
                const p = opts[i];
                if (p > w && p === 5) return `Five? If it were five you'd not be chatting to a gravedigger. ${cap(words(w))}. ${D.long}`;
                if (p > w) return `${cap(words(p))}'s too generous. ${cap(words(w))}. ${D.long}`;
                if (w === 5) return `More than that! ${D.long}`;
                return `More than ${p === 0 ? 'none' : words(p)}! ${cap(words(w))}. ${D.long}`;
            },
            time: () => `Candle's out. Best ever: ${words(w)} ${whitesWord(w)}. ${D.long}`,
            rightP: () => `Correct. Best match: ${D.plain}.`,
            wrongP: i => `Not ${opts[i]}. Best match: ${D.plain}.`,
            timeP: () => `Time's up. Best match: ${D.plain}.`,
            fact, bars, max: Math.max(1, ...bars.map(b => b[1])),
            note: `All ${fmt(S.N)} drawings. ${nightsNote}`
        };
    }

    // ---------- Stone ----------
    function buildStone(whites, pb, S, B) {
        const D = describeBest(B, pb);
        const jackpot = B.w === 5 && B.p;
        let epitaph;
        if (jackpot) epitaph = `“Checked ${fmt(S.N)} times. Won it all on ${dateShort(B.d.drawDate)}. Buried anyway, out of habit.”`;
        else if (!B.d) epitaph = `“Checked ${fmt(S.N)} times. Never matched a thing. Not one ball. Rest easy, you earned it.”`;
        else if (B.w === 0) epitaph = `“Checked ${fmt(S.N)} times. Never matched a white ball. The red one visited ${times(S.pbNights)}. Rest easy.”`;
        else {
            const n = S.dist[B.w] && B.p ? S.distPb[B.w] : S.dist[B.w];
            const what = `${words(B.w)} ${B.w === 1 ? 'ball' : 'balls'}${B.p ? ' and a red one' : ''}`;
            epitaph = n === 1
                ? `“Checked ${fmt(S.N)} times. Came within ${what}, once, in ${monthYear(B.d.drawDate)}. Rest easy.”`
                : `“Checked ${fmt(S.N)} times. Best was ${what}, ${times(n)}, last in ${monthYear(B.d.drawDate)}. Rest easy.”`;
        }
        const hits = new Set(B.hits);
        return {
            balls: whites.map(b => ({ n: b, hit: hits.has(b) })),
            pbHit: B.p && !!B.d,
            epitaph,
            dates: `${dateShort(S.earliest).toUpperCase()} – ${dateShort(S.latest).toUpperCase()} · ${jackpot ? 'JACKPOT' : 'NO JACKPOT'}`,
            mnote: B.d ? `${dateShort(B.d.drawDate)}: drawn ${B.d.whiteBalls.slice().sort((a, b) => a - b).map(pad).join(' · ')}, PB ${pad(B.d.powerball)}.` : 'No closest call to show. There was none.',
            closest: B.d ? `Closest: ${D.short}, ${dateShort(B.d.drawDate)}.` : 'Closest: nothing at all.',
            jackpot
        };
    }

    /**
     * Build the full reading for one ticket.
     * @param {number[]} whitesIn 5 unique white balls, 1-69 (any order)
     * @param {number} pb Powerball, 1-26
     * @param {Array} drawings historical drawings [{drawDate, whiteBalls, powerball}]
     * @param {Array} deck the 78-card tarot deck (TAROT_DECK)
     */
    function buildReading(whitesIn, pb, drawings, deck) {
        const err = ticketError(whitesIn, pb);
        if (err) throw new Error(err);
        if (!Array.isArray(drawings) || !drawings.length) throw new Error('No historical drawings loaded.');
        if (!Array.isArray(deck) || deck.length < 9) throw new Error('Tarot deck missing.');
        const whites = whitesIn.slice().sort((a, b) => a - b);
        const key = ticketKey(whites, pb);
        const S = stats(whites, pb, drawings);
        const B = bestNight(whites, pb, S);
        const rng = rngFrom('quiz:' + key);
        const rounds = [roundOne(whites, S, rng), roundTwo(pb, S, rng), roundThree(whites, pb, S, B, rng)];
        const stone = buildStone(whites, pb, S, B);
        const tarot = buildCards(whites, pb, deck);
        const range = `${monthYear(S.earliest)} to ${monthYear(S.latest)}`;
        const dig = `Dug through ${fmt(S.N)} drawings, ${range}. ` +
            (stone.jackpot ? "And... hold on. One of them's a jackpot. Keep that quiet. Right: quiz time! "
                : 'No jackpot. Not once. Entered in the register. Right: quiz time! ');
        const digP = `${fmt(S.N)} drawings checked (${dateShort(S.earliest)} – ${dateShort(S.latest)}). ${stone.jackpot ? 'This ticket hit the jackpot once.' : 'No jackpot.'} `;
        return {
            key, whites, pb, N: S.N, yearN: S.yearN, earliest: S.earliest, latest: S.latest,
            rounds, stone, dig, digP,
            cards: tarot.cards, guesses: tarot.guesses, guessAnswer: tarot.answer, guessLines: tarot.guessLines
        };
    }

    const api = { buildReading, ticketError, ticketKey, words, pad, rngFrom, MEANINGS };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.LedgerReading = api;
})(typeof window !== 'undefined' ? window : this);
