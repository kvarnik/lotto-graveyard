# Lotto Graveyard

**Play it: [lottograveyard.com](https://lottograveyard.com)**

A game show for losing lottery tickets. Enter your Powerball numbers and Mort, the gravedigger who keeps the Burial Register, quizzes you on how badly they've done across every drawing since 2015. Then he carves them a tombstone. Tomba, the fortune teller at the back of the yard, reads three tarot cards for them. You leave with a torn page from the register to share.

![The Tonight's Contestant page of the Burial Register. On the left page, an etching of Mort, a lottery ball in a top hat holding a lantern and a shovel, says: "Five white balls, 1 to 69. Then the red one, 1 to 26. The hand writes them in, I comment." On the right page, a register line holds the white balls 42, 28, 16, 15 and 8 and the red Powerball 4, each under a small skull, with buttons for Scan ticket instead, Use the sample ticket, Back and Let's dig.](assets/lotto-graveyard-capture.png)

Kiroween 2026 category: **Costume Contest**.

## Why it exists

Most lottery tickets lose, and most people who buy one never find out how close their numbers ever came. Lotto Graveyard gives a losing ticket a send-off: real statistics from real drawings, told by a host who jokes about the odds and never about you. It's built for people who already play, not to get them to play more. Mort steers players away from buying more tickets, the fortunes never promise a win, and the game page carries the problem-gambling helpline (1-800-522-4700).

## How a game works

The page is a burial register drawn as an old ledger, lit by one candle. Mort's lines appear in the margin as if an unseen hand were writing them.

1. **The Index.** Mort introduces the show.
2. **Tonight's Contestant.** Type your 5 white balls (1–69) and Powerball (1–26), scan the ticket with your camera, or use the sample ticket. Mort comments on each number as you enter it and explains any mistake.
3. **Rounds I–III.** Three multiple-choice questions about your own numbers, built from the historical data. Each round has a 10-second candle timer, which you can pause.
   - Which of your white balls turned up most in the past year?
   - How many times did your Powerball turn up in the past year?
   - How many white balls were in your numbers' best-ever match?

   Each reveal shows the true figure, a bar chart and the drawing it came from. Every right answer earns a shovel.
4. **The tombstone.** Your numbers on a headstone, with an epitaph, your score and the dates of the drawings checked. Your closest-call balls are highlighted.
5. **Bonus round.** Tomba takes over. She asks which of four cards will show up as your Present, then turns over Past, Present and Future with a short reading for each. A right guess earns a fourth shovel.
6. **The torn page.** Your score, numbers and tarot reading on a page torn from the register. Share it through the device's share sheet (with a PNG of the page), post it to X, Facebook or WhatsApp, download the image, or copy the text.

The same ticket always gets the same questions, tombstone and cards, whatever order you enter the numbers in.

## Why it matters

Americans spend [more than $100 billion a year](https://knowledge.wharton.upenn.edu/article/why-do-people-play-the-lottery/) on lottery tickets, and in the poorest zip codes the average adult spends [almost 5% of their income](https://fortune.com/2024/04/04/lottery-tickets-poor-rich-income-powerball-mega-millions-jackpot-odds-les-bernal-stop-predatory-gambling/) on them. Researchers [recommend](https://cssh.northeastern.edu/gap/wp-content/uploads/sites/62/2025/11/ssrn-3660130.pdf) that lottery communications show expected earnings. Almost none do.

Lotto Graveyard shows those numbers, for your own ticket, as a game people actually want to play and share. It doesn't judge players. People enjoy the lottery, and the app takes that seriously. It just makes sure the truth is part of the fun.

## Who it's for

- **People who already play:** see how your numbers have done, honestly.
- **Teachers:** a ready-made probability and money lesson.
- **Responsible-gambling and financial-education groups:** a shareable, non-preachy way to reach players.

## Designed not to encourage play

- No links to buy tickets, ever
- Jackpot odds stated plainly: 1 in 292,201,338
- Near misses shown as data, not excitement
- Jokes about the odds, never about the player
- Problem-gambling helpline (1-800-522-4700) on every page

### Accessibility

- Every line Mort and Tomba say has a plain twin with no jokes or slang. Screen readers get the plain line through `aria-live` regions.
- **Skip the chatter** switches the whole show to the plain lines.
- Keyboard play throughout: keys A–D answer questions, Enter or Space hurries the writing hand, and a skip link jumps to the register.
- The candle timer can be paused, and animations stop when the system asks for reduced motion.

## From Lambda and Bedrock to pre-cached fortunes

The tarot readings went through three versions.

**Version 1: live AI fortunes.** The first spec (`.kiro/specs/ticket-graveyard/`) had the user type a question. The page then sent the question and three seeded cards to an AWS Lambda function (`lambda/fortune-generator/index.py`). The Lambda called Claude 3 Haiku on Amazon Bedrock and returned a fortune. `js/fortune-client.js` handled timeouts and up to 3 retries, and an AWS CDK stack (`cdk/`) deployed the function with Bedrock permissions.

That worked, but it put a paid, rate-limited backend behind a static joke site. Every reading cost a model call and waited on one. It needed AWS credentials and CORS set up to run at all. The output also couldn't be reviewed before players saw it, which mattered once the characters had firm rules: never promise a win, never mock the player, never encourage buying tickets.

**Version 2: seeded cards, no fortune.** When the app became Mort's Quiz Night (`js/ledger-reading.js`), the cards were dealt from a seed built from the ticket and shown with their plain meanings. There was no AI call at all.

**Version 3: pre-cached fortunes written through a Kiro power.** Tomba's readings are now LLM output generated ahead of time, reviewed and committed to the repo:

- `config.json` sets the pool size (`poolSize`, 1–1000; currently 5).
- `fortunes/000.json` … `fortunes/NNN.json` each hold one 3-card reading.
- The page hashes the ticket's numbers to pick a fortune file, so a given ticket always gets the same reading. If a file can't be loaded, it falls back to the seeded spread with plain meanings.

The fortunes are written in Kiro by the **Tarotmancer** power (`.kiro/powers/tarotmancer/`). The work is split so that the model only writes:

- `scripts/fortunes.js deal` deals the cards, never the model. That keeps the deck rules fixed: 3 different cards from the 78-card deck, at least one Major Arcana.
- The agent fills in only the `reading` fields, in Tomba's voice from `.kiro/steering/tarotmancer.md`.
- `scripts/fortunes.js check` enforces the rules: every reading filled in, cards valid, 50 words or fewer per fortune.
- `scripts/fortunes.js commit` commits only `fortunes/` and `config.json`. `history` and `restore` roll the pool back.
- The **Regenerate Tomba's fortunes** hook (`.kiro/hooks/regenerate-fortunes.kiro.hook`) runs the whole workflow on demand.

As a result, the live site makes no AI calls. It's fully static, costs nothing per reading, and responds instantly. Every fortune a player sees has been checked by the script and is in version control. The trade-off is that readings no longer answer a personal question, and players share a fixed pool of readings.

The Lambda, CDK stack and `js/fortune-client.js` are still in the repo as the version 1 record. The current page doesn't load them.

## Built with Kiro

The full write-up, covering the strategy, specs compared with vibe coding, steering, hooks, powers and testing, is in [docs/KIRO.md](docs/KIRO.md).

| Kiro feature | Where | What it does |
|---|---|---|
| Specs | `.kiro/specs/ticket-graveyard/` | Version 1 of the app: requirements, design (with 8 correctness properties) and tasks. All 8 properties are tested (`npm run test:v1`). |
| Specs | `.kiro/specs/funeral-march-redesign/` | The bold "Funeral March" visual redesign, whose tokens the current CSS still uses |
| Steering | `.kiro/steering/mort-character.md` | Mort's voice, hard rules and the plain-twin rule. Loaded only for the files where Mort speaks (`fileMatch`). |
| Steering | `.kiro/steering/tarotmancer.md` | Tomba's voice and the fortune format. Loaded only for `fortunes/**` and the fortune script. |
| Hook | `.kiro/hooks/regenerate-fortunes.kiro.hook` | Manually triggered. Regenerates and commits the fortune pool. Uses the legacy IDE hook format, because the current format has no manual trigger. |
| Hook | `.kiro/hooks/test-on-ledger-save.json` | Runs `npm test` whenever the Kiro agent saves `js/ledger-reading.js` (`PostFileSave` trigger) |
| Power | `.kiro/powers/tarotmancer/` | Generates, checks, replaces, commits and restores the fortunes |
| Power | `.kiro/powers/kiroween-judge/` | Scores the project offline against the Kiroween 2026 rules and suggests improvements |

## Architecture

- **Frontend:** static HTML, CSS and JavaScript with no framework and no build step.
  - `index.html`: the whole show, including the hand-drawn SVG etchings of Mort, Tomba and the candle
  - `css/ticket-graveyard.css`: the ledger design and its design tokens
  - `js/ledger-reading.js`: pure functions that build every question, answer, line, tombstone and spread for a ticket. No DOM, so it runs in Node tests too.
  - `js/ticket-graveyard-app.js`: the UI, timer, host dialogue, scanner and sharing
  - `js/share-image.js`: draws the torn page as a PNG on a canvas
  - `js/webcam-scanner.js`: camera capture and OCR. Tesseract.js is loaded from jsDelivr only when the camera opens, and everything runs in the browser.
  - `js/tarot-deck.js`, `assets/tarot/`: the 78-card deck, using the public domain 1909 Rider-Waite images
- **Data:** `data/historical-data.json` holds every Powerball drawing since January 2015 (1,497 as of Nov 21, 2026). `scripts/fetch-powerball-data.js` downloads them from the New York State Open Data API (`data.ny.gov`).
- **Fortunes:** `config.json` and `fortunes/*.json` (see above).
- **Automation:**
  - `.github/workflows/update-lottery-data.yml` refreshes the drawings nightly at 2am UTC and commits the change.
  - `.github/workflows/deploy.yml` deploys the site to GitHub Pages on every push to `main`.
- **Hosting:** GitHub Pages, served at [lottograveyard.com](https://lottograveyard.com).

## Run it locally

Requirements: Node.js 20+.

```bash
git clone https://github.com/kvarnik/lotto-graveyard.git
cd lotto-graveyard
npm install
npm run serve        # http://localhost:8000
```

Any static server works, for example `python3 -m http.server 8000`. The camera scanner needs HTTPS or `localhost`.

Refresh the drawings by hand:

```bash
npm run fetch-data
```

## Tests

All tests live in `tests/`.

```bash
npm test
```

`npm test` runs the two checks for the current app:

- `tests/ledger-reading.test.js` builds a full game for every white ball in every slot, every Powerball, edge-case and real winning tickets, synthetic data for the tie and never-matched paths, and 20,000 random tickets. It checks every round, every answer (including time-outs), the tombstone, the cards and the guess, and that no text contains `undefined`, `NaN` or `null`.
- `node scripts/fortunes.js check` validates the fortune pool.

In Kiro, `npm test` runs automatically whenever the agent saves `js/ledger-reading.js` (hook: `.kiro/hooks/test-on-ledger-save.json`). File hooks fire on the agent's edits, not on edits you make by hand, so run `npm test` yourself after manual changes.

The rest are from version 1:

- `tests/unit/`: Node tests for the version 1 modules (analysis, data loader, tarot, tombstone, validation). They include checks for all 8 correctness properties in `.kiro/specs/ticket-graveyard/design.md`, each run over 200 seeded random cases. Run them all with `npm run test:v1`, or one at a time with `node`, for example `node tests/unit/validation.test.js`. `npm run test:all` runs both sets.
- `tests/browser/`: manual test pages. Serve the repo root and open them in a browser, for example `http://localhost:8000/tests/browser/webcam-test.html`.

## Regenerate the fortunes

Open the project in Kiro, then either run the **Regenerate Tomba's fortunes** hook or ask for it ("regenerate the fortunes with a pool of 50"). To change the pool size, ask Kiro to do it, or set `poolSize` in `config.json` first. The power deals, writes, checks and commits the pool but doesn't push. The live site updates after you push to `main`.

## Version 1 backend (not used by the live site)

The Lambda fortune generator is kept for reference. To deploy it, see `cdk/README.md` and `cdk/DEPLOYMENT_GUIDE.md`. It expects AWS credentials with Bedrock access, and `BEDROCK_MODEL_ID` defaults to `anthropic.claude-3-haiku-20240307-v1:0`.

## License

GPL-3.0. See [LICENSE](LICENSE). The tarot card images are the 1909 Rider-Waite deck, which is in the public domain.

For entertainment only. If playing stops being fun, call 1-800-522-4700.
