---
name: score-kiroween-project
description: Score the current project against the Kiroween 2026 hackathon rules and judging criteria, then give 10 ranked suggestions to raise the score. Runs offline using bundled rules.
---

# Score a Kiroween 2026 project

Use this skill when the user asks to score, judge, grade, or review their project
for the Kiroween hackathon, or asks how to improve their chances.

## Ground rules

- **Stay inside the project repo.** All files this skill needs live in the
  project at `.kiro/powers/kiroween-judge/skills/score-kiroween-project/`
  (called the skill folder below). Use that exact path. Never search the
  filesystem for the skill or its files, and never read or list anything
  outside the project root. If the skill folder is missing, tell the user and
  stop.
- **Do not use web search or web fetch.** Everything you need is in the skill
  folder's `references/` and in the user's repo. The bundled rules are a snapshot dated Nov 16, 2026. If
  the user says the rules changed, ask them to paste the new text.
- **Read-only.** Do not edit the user's project during scoring. Offer to implement
  suggestions afterwards.
- **Judge like the judges.** Score on what a judge would see in the repo, README,
  write-up, and video. Do not give credit for features you could not find.
- **Be specific.** Every score and suggestion must cite files, paths, or facts
  from the repo.

## Step 1: Load the rules and rubric

Read all three reference files before looking at the project. They are in
`.kiro/powers/kiroween-judge/skills/score-kiroween-project/references/`:

- `references/kiroween-2026-rules.md`: requirements, categories, criteria, prizes
- `references/scoring-rubric.md`: scoring anchors and how to pick suggestions
- `references/report-template.md`: the output format

## Step 2: Collect evidence

Run the bundled script from the project root. It is read-only and makes no
network calls:

```bash
bash .kiro/powers/kiroween-judge/skills/score-kiroween-project/scripts/collect-evidence.sh .
```

If the script cannot run, collect the same facts by hand with git and file reads.

Then read, at minimum:

1. The README and any Devpost draft, Kiro write-up, or video script the script lists.
2. Every file under `.kiro/`: specs (requirements, design, tasks), steering, hooks,
   agents, and MCP settings. Check that spec tasks match code that exists.
3. The main entry points of the app (for example `index.html`, `src/main.*`,
   `app.py`) and its main styles, enough to judge the design and completeness.
4. Test files, especially any property-based tests.

Keep reading proportional: skim large generated files, and skip `node_modules`,
build output, and lockfiles.

## Step 3: Settle the inputs you cannot see

Some evidence lives outside the repo. Use what the user has told you in the
conversation. For anything still missing, do not stop to ask. State an assumption
in the report and mark the item ❓:

- **Category**: use the one the user named. Otherwise infer the best fit from the
  category definitions and say why.
- **Video, live URL, Devpost text**: if the user gave links, you may not open
  them (no web access). Note them as provided but unverified.
- **Bonus eligibility** (student, startup, Kiroween 2025 registration): unknown
  unless the user said so.

## Step 4: Score

1. **Submission requirements**: fill in every row of the requirements table in the
   template. Treat these as disqualification risks and always flag them:
   - `.kiro/` missing, untracked, or gitignored
   - no LICENSE file, or a repo that is not on GitHub
   - commits before Oct 30, 2026 with no disclosure of pre-existing work
   - committed secrets
   - Skeleton Crew without two app folders
2. **Stage One gate**: pass/fail per the rubric.
3. **Stage Two**: score each of the five criteria from 0 to 10 using the rubric
   anchors. Give a confidence level and one or two lines of concrete evidence for
   each. Sum to a total out of 50.
4. **Bonus prizes**: note which are within reach and what each needs.

## Step 5: Write 10 suggestions

Follow "Choosing the 10 suggestions" in the rubric. Give exactly 10. Put blockers
first, then order by estimated points per hour of effort. Each suggestion names
the criterion, the estimated gain, the effort (S/M/L), and the specific files or
features to change. End with an estimated total if all 10 are done, and keep that
estimate realistic.

## Step 6: Deliver

- Reply in chat using `.kiro/powers/kiroween-judge/skills/score-kiroween-project/references/report-template.md`.
- If the user asks for a file, save the report as `KIROWEEN_SCORECARD.md` at the
  project root. Otherwise do not create files.
- Close by offering to implement any of the suggestions.
