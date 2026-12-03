# How Lotto Graveyard was built with Kiro

Lotto Graveyard went through three versions in Kiro, and each one used Kiro differently. Version 1
was built spec-first. The redesign was a second spec with one commit per task. The current game,
Mort's Quiz Night, grew out of mockups and steering files, with hooks and a custom power doing the
repetitive work. This page explains what I used, where it is in the repo, and what each part
changed.

| Kiro feature | Files | Used for |
|---|---|---|
| Specs | `.kiro/specs/ticket-graveyard/`, `.kiro/specs/funeral-march-redesign/` | Version 1 of the app and the Funeral March redesign |
| Steering | `.kiro/steering/mort-character.md`, `.kiro/steering/tarotmancer.md` | The voices and hard rules of Mort and Tomba, loaded only for the files where they speak |
| Hooks | `.kiro/hooks/test-on-ledger-save.json`, `.kiro/hooks/regenerate-fortunes.kiro.hook` | Tests on every agent save of the game logic, and one-click fortune regeneration |
| Powers | `.kiro/powers/tarotmancer/`, `.kiro/powers/kiroween-judge/` | Writing and managing the fortune pool, and scoring the project against the hackathon rules |
| Correctness properties | `.kiro/specs/ticket-graveyard/design.md`, `tests/unit/` | 8 properties from the spec, each tested over 200 generated cases |

KIRO IDE was used as the main platform.

## Version 1: spec-driven

The first spec, `.kiro/specs/ticket-graveyard/`, was written requirements-first (`.config.kiro`
records `"workflowType": "requirements-first"`). It has three parts:

- **`requirements.md`**: 12 requirements in EARS form ("WHEN … THE System SHALL …"). They cover
  number entry and the webcam scanner, historical analysis, the tombstone, the tarot question,
  the AI fortune and the Lambda API, plus responsive design, hosting and accessibility.
- **`design.md`**: the architecture (static site, Lambda function URL, a nightly GitHub Action for
  data), the module interfaces, and 8 correctness properties such as "for any seed, the three
  cards are distinct".
- **`tasks.md`**: 18 top-level tasks with sub-tasks. Each one names the requirements it satisfies.

Kiro executed the tasks one by one. `tasks.meta.json` shows execution history for 63 tasks, all on
Nov 23, 2026, about two hours of wall-clock time. That code is what the first commit on Nov 24
contains. The per-task reports from that run are in `docs/archive/`.

What the spec did well:

- **Traceability.** Every task points at requirement numbers, so when something looked wrong I
  could check what it was supposed to do instead of guessing.
- **Scope.** The requirements fixed the edges up front: 200-character questions, the 1–69 and 1–26
  ranges, a 30-second OCR timeout, and the retry policy for the fortune call.
- **Properties instead of examples.** Writing "for any ticket, the same seed gives the same cards"
  in the design forced the tests to check rules rather than a few hand-picked tickets.

What it didn't do well: the spec described a product I later decided against. It optimised for
features (a typed question, a live AI fortune, a CDK stack) before I knew what made the app fun.

## The redesign: a spec as a task list

`.kiro/specs/funeral-march-redesign/` reskinned version 1 as the bold "Funeral March" look. Its
`tasks.md` is written as a sequence of small, committable steps, each ending with the exact
commit message. The git history follows it: "Setup: Add Bungee and Bricolage Grotesque fonts",
"CSS: Add Funeral March design tokens and base styles", and so on through the social meta tags.
The status list at the top of that file maps each task to its commit.

The Funeral March page was later replaced, but its design tokens (`--ink`, `--mustard`, `--cream`,
`--red`, Bungee and Bricolage Grotesque, 3px ink borders and offset shadows) are still the first
block of `css/ticket-graveyard.css`. Putting the design system in a spec meant it outlived the
layout it was written for.

## Version 2 and 3: mockups, steering and vibe coding

The current game didn't come from a spec. I explored it as HTML mockups. Mockup 11, a
Jackbox-style quiz night, became the game. Then I built it conversationally with Kiro, with
steering doing the job the spec had done before: keeping the output consistent.

**Spec-driven compared with vibe coding, in this project:**

| | Spec (version 1) | Vibe coding with steering (Quiz Night) |
|---|---|---|
| Good for | A well-understood feature set with many edges (validation, OCR, API retries) | Finding out what is fun, and iterating on tone and feel |
| Consistency came from | Requirements and tasks | Steering files and tests that run on every save |
| Cost | Built things I later threw away (Lambda, CDK stack, fortune client) | No written plan for the game logic, so the tests had to carry the rules |

The ability to quickl switch between multiple prompt sessions was helpful in Kiro. Both for parallel development and seperation of ideas.

The rules from the spec didn't disappear. They moved into `tests/ledger-reading.test.js`, which
builds a full game for every white ball in every slot, every Powerball, real winning tickets,
synthetic tie and never-matched data, and 20,000 random tickets. It checks every round and answer
and that no text shows `undefined`, `NaN` or `null`.

## Steering: two characters, loaded only where they speak

Both steering files use `inclusion: fileMatch`, so Kiro loads a character's voice only when it is
editing that character's lines:

- **`mort-character.md`** loads for `js/ticket-graveyard-app.js`, `js/ledger-reading.js`,
  `index.html` and the Lambda. It defines Mort's voice (dry British gravedigger, short lines,
  setup first and dry tag last) and seven hard rules: never mock the player, never encourage
  buying tickets, never hint at a win, spooky but not gory, no real people, real data only, and
  hands off the helpline text.
- **`tarotmancer.md`** loads only for `fortunes/**/*.json`, `scripts/fortunes.js` and the
  Tarotmancer power. It defines Tomba's voice: a theatrical accent written through grammar and
  word order, never phonetic spelling or stereotypes. Each fortune moves from an omen to a dry
  payoff and stays under 50 words.

Two strategies helped most:

1. **The plain-twin rule.** Every line Mort says must come with a joke-free "plain" twin that
   carries the same facts. The steering file states this as a rule with examples
   (`right`/`rightP`, `wrong`/`wrongP`). As a result, every line Kiro wrote arrived with its
   accessible version, and the twins feed the `aria-live` regions and the **Skip the chatter**
   mode.
2. **Do and don't pairs plus a checklist.** Concrete pairs ("Do: *Thirty-eight. Fine. I've buried
   worse.* Don't: *LOL 38?? Bad pick, mate!*") and a pre-commit checklist were more effective
   than adjectives like "dry" or "kind".

Using `fileMatch` instead of always-on steering kept Mort's slang out of unrelated work such as
the data script and the deploy workflow, and kept the two voices from blending.

## Hooks

- **`test-on-ledger-save.json`** (`PostFileSave`, matcher `js/ledger-reading\.js$`) runs
  `npm test` whenever the agent saves the game logic. `js/ledger-reading.js` builds every
  question, answer and line, so any edit there, even a copy change from the steering file,
  re-runs the full 20,000-ticket check and the fortune validator straight away. Kiro file hooks
  fire on the agent's own edits, which is exactly when I wanted the check.
 This hook helped track down some corner cases as the interface evolved over time.
- **`regenerate-fortunes.kiro.hook`** is user-triggered. One click asks the agent to run the
  Tarotmancer workflow end to end at the current pool size. It uses the legacy IDE hook format
  because the current format has no manual trigger.

## Powers: Tarotmancer and Kiroween Judge

### Tarotmancer: AI writes the words, a script enforces the rules

Version 1 called Claude 3 Haiku on Amazon Bedrock for every reading. That meant a paid,
rate-limited backend behind a static site, AWS credentials and CORS just to run it, and output
that no one could review before players saw it. Once the characters had firm rules, unreviewed
output was the real problem.

The Tarotmancer power (`.kiro/powers/tarotmancer/`) moves generation into Kiro, ahead of time, and
splits the work so the model only writes:

1. `node scripts/fortunes.js deal` deals the cards: 3 different cards from the 78-card deck, at
   least one Major Arcana. The model never chooses cards, so the deck rules can't drift.
2. The agent fills in only the `reading` fields, in batches of up to 25, in Tomba's voice from
   the steering file.
3. `scripts/fortunes.js check` enforces the format: every reading filled in, valid cards, 50 words
   or fewer. The agent fixes problems until it passes.
4. `scripts/fortunes.js commit` commits only `fortunes/` and `config.json`. `history` and
   `restore` roll the pool back, and `config.json` comes back with it.

The skill also tells the agent what it must not do on its own. It never adds `--force` when the
fortunes have uncommitted changes, and it never pushes.

As a result, the live site makes no AI calls. It costs nothing per reading, responds instantly,
and every fortune a player sees has passed the checker and is in version control. The trade-off
is that readings no longer answer a personal question.

### Kiroween Judge: scoring the project against the rules

`.kiro/powers/kiroween-judge/` bundles a snapshot of the Kiroween 2026 rules, a scoring rubric
with anchors for each criterion, and a read-only evidence script
(`scripts/collect-evidence.sh`). The script checks `.kiro/` contents and git status, the license,
commit dates against the submission window, tests, theme signals and possible secrets. Running it
on this repo turned up gaps that this page and the matching changes fix: no write-up of the Kiro
strategy, redesign tasks that had shipped but looked undone, and spec properties that had no
tests.

## Testing the spec's correctness properties

The 8 properties in `.kiro/specs/ticket-graveyard/design.md` are tested in the existing Node test
files. `tests/unit/random-cases.js` generates 200 cases per property from a fixed seed with
`seedrandom`, which is already a dependency, so the project needs no new one. Each check carries the spec's tag (`Feature: ticket-graveyard, Property N`), and a
failure names the case and seed that broke it.

| Property | Test file |
|---|---|
| 1 Lottery Number Validation | `tests/unit/validation.test.js` |
| 2 Question Validation | `tests/unit/test-tarot-validation.js` |
| 3 Historical Match Detection | `tests/unit/test-analysis.js` |
| 4 Closest Match Identification | `tests/unit/test-analysis.js` |
| 5 Frequency Calculation Accuracy | `tests/unit/test-analysis.js` |
| 6 Deterministic Card Selection | `tests/unit/test-tarot.js` |
| 7 Card Uniqueness | `tests/unit/test-tarot.js` |
| 8 Valid Card Selection | `tests/unit/test-tarot.js` |

The property checks found two bugs in `js/analysis.js` that the example tests had missed:

- **Property 5:** the "past year" frequency counted back from today instead of from the latest
  drawing, as task 7.5 specifies. With up-to-date data the two are almost the same, so the
  example tests passed. Against generated registers that end years ago, the counts came out 0.
- **Property 4:** when no drawing shared a single number with the ticket, `_findClosestMatch`
  returned no drawing at all, because it only replaced the best match on a strictly higher score
  than 0. Hand-picked tickets never hit this case. Small generated registers did.

Writing the checks also fixed two problems in the tests themselves. A timing assertion ("cached
load is faster") passed or failed at random, and now counts fetches instead. A data-integrity
check flagged 18 real 2015 drawings as invalid because it didn't know Powerball's number ranges
changed on Oct 7, 2015.

Run everything:

```bash
npm test          # current game: 20,000-ticket check and fortune validator
npm run test:v1   # version 1 modules, including the 8 spec properties
npm run test:all  # both
```
