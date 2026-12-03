/**
 * Test script for HistoricalAnalysis module
 * Run with: node tests/unit/test-analysis.js
 */

const fs = require('fs');
const path = require('path');

// Mock CONFIG for Node.js environment
global.CONFIG = {
    DATA_FILE_PATH: '/data/historical-data.json',
    CDN_TIMEOUT_MS: 10000,
    ERROR_MESSAGES: {
        DATA_LOAD_ERROR: 'Historical lottery data is currently unavailable. Please try again later.'
    }
};

// Mock DataLoader for Node.js testing
class DataLoader {
    constructor() {
        this.dataFilePath = path.join(__dirname, '..', '..', 'data', 'historical-data.json');
    }
    
    async loadHistoricalData() {
        const rawData = fs.readFileSync(this.dataFilePath, 'utf8');
        const data = JSON.parse(rawData);
        return data;
    }
}

// Load HistoricalAnalysis by evaluating it in the global scope
const analysisCode = fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'analysis.js'), 'utf8');
// Extract just the class definition and assign to global
const classMatch = analysisCode.match(/class HistoricalAnalysis \{[\s\S]*?\n\}/);
if (classMatch) {
    eval(`global.HistoricalAnalysis = ${classMatch[0]}`);
} else {
    throw new Error('Could not extract HistoricalAnalysis class');
}
const HistoricalAnalysis = global.HistoricalAnalysis;
const { RUNS, forAll } = require('./random-cases.js');

let passed = 0;
let failed = 0;
function check(name, condition, detail) {
    if (condition) {
        console.log(`✓ ${name}`);
        passed++;
    } else {
        console.log(`✗ ${name}${detail ? '\n  ' + detail : ''}`);
        failed++;
    }
}

// Reference implementations, written straight from the spec, to compare against
const DAY = 24 * 60 * 60 * 1000;
const whiteMatches = (drawing, t) => t.whiteBalls.filter(b => drawing.whiteBalls.includes(b)).length;
const total = (drawing, t) => whiteMatches(drawing, t) + (drawing.powerball === t.powerball ? 1 : 0);
// Task 7.5: "past year" is the 365 days up to the latest drawing date in the data
function pastYear(drawings) {
    const latest = Math.max(...drawings.map(d => Date.parse(d.drawDate)));
    return drawings.filter(d => Date.parse(d.drawDate) >= latest - 365 * DAY);
}

// A synthetic register of 1-60 drawings, newest first, every 3 days back from a random date
function syntheticDrawings(rng) {
    const start = Date.parse('2026-11-30') - rng.int(0, 2000) * DAY;
    return Array.from({ length: rng.int(1, 60) }, (_, i) => {
        const t = rng.ticket();
        return {
            drawDate: new Date(start - i * 3 * rng.int(1, 4) * DAY).toISOString().slice(0, 10),
            whiteBalls: t.whiteBalls.sort((a, b) => a - b),
            powerball: t.powerball
        };
    });
}
// Tickets biased towards the register so partial and exact matches actually occur
function ticketNear(rng, drawings) {
    const t = rng.ticket();
    if (rng.int(0, 2) === 0) return t;
    const d = rng.pick(drawings);
    const keep = rng.int(0, 5);
    const balls = new Set(d.whiteBalls.slice(0, keep));
    while (balls.size < 5) balls.add(rng.int(1, 69));
    return { whiteBalls: [...balls], powerball: rng.int(0, 1) ? d.powerball : t.powerball };
}
function withDrawings(drawings) {
    const a = new HistoricalAnalysis();
    a.drawings = drawings;
    a.loaded = true;
    return a;
}

async function runTests() {
    console.log('='.repeat(60));
    console.log('Testing HistoricalAnalysis Module');
    console.log('='.repeat(60));

    const analysis = new HistoricalAnalysis();

    console.log('\n[Real data]');
    try {
        await analysis.loadData();
    } catch (error) {
        check('Loads data/historical-data.json', false, error.message);
        return false;
    }
    const status = analysis.getDataStatus();
    check(`Loads data/historical-data.json (${status.drawingsCount} drawings)`, status.loaded && status.drawingsCount > 0);

    const recent = analysis.drawings[0];
    const r1 = analysis.analyze({ whiteBalls: recent.whiteBalls, powerball: recent.powerball });
    check('Most recent drawing is found as an exact match',
        r1.exactMatch && r1.exactMatch.drawDate === recent.drawDate,
        `got ${r1.exactMatch && r1.exactMatch.drawDate}`);

    const mid = analysis.drawings[Math.floor(analysis.drawings.length / 2)];
    const r2 = analysis.analyze({ whiteBalls: mid.whiteBalls, powerball: mid.powerball });
    check('Middle drawing is found as an exact match', !!r2.exactMatch && total(r2.exactMatch, mid) === 6);

    const d10 = analysis.drawings[10];
    const partial = { whiteBalls: [...d10.whiteBalls.slice(0, 4), 99], powerball: d10.powerball };
    const r3 = analysis.analyze(partial);
    check('Four whites + Powerball is the closest match, not an exact match',
        !r3.exactMatch && r3.closestMatch.whiteMatches === 4 && r3.closestMatch.powerballMatch === true,
        `got exact=${!!r3.exactMatch}, closest ${r3.closestMatch.whiteMatches} + PB ${r3.closestMatch.powerballMatch}`);

    const r4 = analysis.analyze({ whiteBalls: [1, 2, 3, 4, 5], powerball: 10 });
    check('Date range spans the oldest to newest drawing',
        r4.dateRange.latest === recent.drawDate &&
        r4.dateRange.earliest === analysis.drawings[analysis.drawings.length - 1].drawDate);
    check('Total drawings equals the size of the register', r4.totalDrawings === analysis.drawings.length);

    let threw = 0;
    for (const bad of [null, { whiteBalls: [1, 2, 3] }]) {
        try { analysis.analyze(bad); } catch (e) { threw++; }
    }
    check('Rejects null and incomplete input', threw === 2);

    console.log(`\n[Properties, ${RUNS} generated registers and tickets each]`);

    // Feature: ticket-graveyard, Property 3: Historical Match Detection (Requirements 3.1, 3.2, 3.3)
    let problem = forAll('property-3', (rng) => {
        const drawings = syntheticDrawings(rng);
        const t = ticketNear(rng, drawings);
        const a = withDrawings(drawings);
        const result = a.analyze(t);
        for (const d of drawings) {
            if (a._countWhiteBallMatches(d.whiteBalls, t.whiteBalls) !== whiteMatches(d, t)) {
                return `white match count wrong for ${d.drawDate}`;
            }
        }
        const expectedExact = drawings.find(d => total(d, t) === 6) || null;
        const gotExact = result.exactMatch;
        if (!!expectedExact !== !!gotExact || (gotExact && total(gotExact, t) !== 6)) {
            return `exact match: expected ${expectedExact && expectedExact.drawDate}, got ${gotExact && gotExact.drawDate}`;
        }
        return null;
    });
    check('Property 3: Historical Match Detection', !problem, problem);

    // Feature: ticket-graveyard, Property 4: Closest Match Identification (Requirement 3.4)
    problem = forAll('property-4', (rng) => {
        const drawings = syntheticDrawings(rng);
        const t = ticketNear(rng, drawings);
        const best = withDrawings(drawings).analyze(t).closestMatch;
        const expectedTotal = Math.max(...drawings.map(d => total(d, t)));
        if (!best.drawing) return `no closest drawing returned (best possible total ${expectedTotal})`;
        const gotTotal = best.whiteMatches + (best.powerballMatch ? 1 : 0);
        // With ties, any drawing that reaches the maximum is acceptable
        if (gotTotal !== expectedTotal || total(best.drawing, t) !== expectedTotal) {
            return `expected total ${expectedTotal}, got ${gotTotal} (${best.drawing.drawDate})`;
        }
        return null;
    });
    check('Property 4: Closest Match Identification', !problem, problem);

    // Feature: ticket-graveyard, Property 5: Frequency Calculation Accuracy (Requirements 3.6, 3.7, 3.8)
    problem = forAll('property-5', (rng) => {
        const drawings = syntheticDrawings(rng);
        const t = ticketNear(rng, drawings);
        const freq = withDrawings(drawings).analyze(t).frequency;
        const year = pastYear(drawings);
        for (const b of t.whiteBalls) {
            const expected = year.filter(d => d.whiteBalls.includes(b)).length;
            if (freq.whiteBalls[b] !== expected) return `white ball ${b}: expected ${expected}, got ${freq.whiteBalls[b]}`;
        }
        // Powerball is counted only against the red ball, never against the whites
        const expectedPb = year.filter(d => d.powerball === t.powerball).length;
        if (freq.powerball !== expectedPb) return `Powerball ${t.powerball}: expected ${expectedPb}, got ${freq.powerball}`;
        return null;
    });
    check('Property 5: Frequency Calculation Accuracy', !problem, problem);

    console.log('\n' + '='.repeat(60));
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Total: ${passed + failed}`);
    return failed === 0;
}

runTests().then(ok => process.exit(ok ? 0 : 1)).catch(error => {
    console.error('Test failed:', error);
    process.exit(1);
});
