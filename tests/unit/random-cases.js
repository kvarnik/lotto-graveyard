// Seeded random inputs for the property checks in tests/unit/.
// Each property in .kiro/specs/ticket-graveyard/design.md is checked over RUNS
// generated cases (the spec asks for at least 100). The seed is fixed so a failure
// always reproduces; set PROPERTY_SEED to try a different sample.
const seedrandom = require('seedrandom');

const RUNS = 200;
const SEED = process.env.PROPERTY_SEED || 'lotto-graveyard';

function makeRng(label) {
    const rng = seedrandom(`${SEED}:${label}`);
    const int = (min, max) => min + Math.floor(rng() * (max - min + 1));
    return {
        int,
        pick: (list) => list[int(0, list.length - 1)],
        // 5 distinct white balls (1-69) and a Powerball (1-26)
        ticket() {
            const balls = new Set();
            while (balls.size < 5) balls.add(int(1, 69));
            return { whiteBalls: [...balls], powerball: int(1, 26) };
        },
        string(maxLength, alphabet = 'abc XYZ?!\t\n ') {
            let s = '';
            const len = int(0, maxLength);
            for (let i = 0; i < len; i++) s += alphabet[int(0, alphabet.length - 1)];
            return s;
        }
    };
}

// Runs check(rng, i) RUNS times. Returns null on success, or a message naming the
// first failing case so the property can be reported like any other test.
function forAll(label, check) {
    const rng = makeRng(label);
    for (let i = 0; i < RUNS; i++) {
        const problem = check(rng, i);
        if (problem) return `case ${i} (PROPERTY_SEED=${SEED}): ${problem}`;
    }
    return null;
}

module.exports = { RUNS, SEED, makeRng, forAll };
