// Runs every version 1 test in tests/unit/ and reports one line per file.
// Usage: npm run test:v1   (add --verbose to see each file's own output)
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'unit');
const verbose = process.argv.includes('--verbose');
const files = fs.readdirSync(dir)
    .filter(f => f.endsWith('.js') && f !== 'random-cases.js') // random-cases.js is a helper
    .sort();

let failures = 0;
for (const f of files) {
    const run = spawnSync(process.execPath, [path.join(dir, f)], { encoding: 'utf8' });
    const ok = run.status === 0;
    if (!ok) failures++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} tests/unit/${f}`);
    if (verbose || !ok) process.stdout.write((run.stdout || '') + (run.stderr || ''));
}
console.log(failures ? `\n${failures} of ${files.length} files failed.` : `\nOK: all ${files.length} files passed.`);
process.exit(failures ? 1 : 0);
