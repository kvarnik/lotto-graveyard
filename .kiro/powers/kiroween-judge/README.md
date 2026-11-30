# Kiroween Judge (Kiro power)

Scores a project against the Kiroween 2026 hackathon rules and suggests 10
ranked improvements. The rules are bundled, so it never needs web access.

## What it does

1. Runs a read-only script that collects repo evidence: `.kiro/` contents and
   git status, license, README, commit dates against the submission period,
   tests and PBT, theme signals, repo hygiene, and possible secrets.
2. Checks the hard submission requirements and the Stage One pass/fail gate.
3. Scores the five Stage Two criteria (Potential Impact, Technological
   Implementation, Design, Innovation/Idea, Presentation) out of 10 each, with
   confidence levels.
4. Lists 10 concrete suggestions: blockers first, then highest points per hour.

## Layout

```text
.kiro/powers/kiroween-judge/
├── plugin.json
└── skills/score-kiroween-project/
    ├── SKILL.md
    ├── scripts/collect-evidence.sh
    └── references/
        ├── kiroween-2026-rules.md
        ├── scoring-rubric.md
        └── report-template.md
```

## Install

Kiro IDE → Powers panel → **Add Custom Power** → **Import power from a folder** →
select `.kiro/powers/kiroween-judge` in this repo → **Install**.

## Use

In any project, ask something like:

- "Score my project for Kiroween"
- "Judge my Kiroween hackathon submission. Category is Costume Contest."

Give the category, video link, and any bonus eligibility in the prompt for a
more accurate score.

## Updating the rules

Edit `skills/score-kiroween-project/references/kiroween-2026-rules.md` if
Devpost publishes a rules update.
