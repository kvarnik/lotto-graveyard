---
name: tarotmancer-fortunes
description: Generate, regenerate, replace, check, commit or restore the Lotto Graveyard tarot fortunes in fortunes/NNN.json. Use when the user asks to generate or regenerate fortunes, change the pool size, rewrite or replace specific fortunes, or roll the fortunes back to an earlier version.
---

# Tomba's fortunes (Tarotmancer power)

The Lotto Graveyard shows each ticket one prepopulated 3-card reading (Past, Present, Future).
The site picks the file deterministically from the ticket's numbers and `poolSize`.

- `config.json` holds `{ "poolSize": N }` (1-1000).
- `fortunes/000.json` … `fortunes/<N-1>.json` hold one reading each.
- `scripts/fortunes.js` deals the cards, validates, commits and restores. **Cards are always dealt by
  the script, never chosen by you**, so the deck rules (78 cards, 3 different, at least one Major
  Arcana, all upright) can't drift.

Run every command from the project root.

## Before writing any reading

Read `.kiro/steering/tarotmancer.md` in full. It defines the voice (mild Eastern European accent
through grammar only, spooky plus funny), the 50-word limit, and the hard rules. Re-read its
checklist before each batch.

## Workflow: regenerate the whole pool (default)

Use this when the user says "generate", "regenerate", "start over" or changes the pool size.

1. **Pool size.** If the user gave a new size, update `poolSize` in `config.json`. Then report the
   size you are about to generate.
2. **Deal.** Run `node scripts/fortunes.js deal`. This deletes every existing fortune and writes new
   files with dealt cards and blank readings.
   - If it refuses because `fortunes/` has uncommitted changes, stop and ask the user whether to
     commit those first (`commit`) or discard them (`deal --force`). Never add `--force` on your own.
3. **Write the readings in batches of up to 25 files.** For each file, read the three dealt cards and
   fill in only the `reading` fields. Don't change `id`, `position` or `card`. Run
   `node scripts/fortunes.js todo` between batches to see what is still blank.
4. **Check.** Run `node scripts/fortunes.js check`. Fix every reported problem in the reading text.
   If a spread itself is the problem, run `redeal <id>` and write that reading again. Repeat until it
   prints `OK`.
5. **Review the voice.** Skim a sample of 5 fortunes (all of them when the pool is 10 or fewer)
   against the checklist in `tarotmancer.md`. Watch for repeated openings and jokes across files.
6. **Commit.** Run `node scripts/fortunes.js commit "regenerate pool of N"`. It commits only
   `fortunes/` and `config.json`, so other work in the repo is untouched. **Don't push.** Tell the
   user that GitHub Pages updates only after they push.
7. **Report** the commit hash, the pool size, and one sample fortune.

## Workflow: replace specific fortunes

Use this when the user wants to rewrite or replace some fortunes without starting over.

- **New words, same cards:** edit the `reading` fields of those files.
- **New cards and new words:** run `node scripts/fortunes.js redeal <id> [<id>...]`, then write the
  readings.

Then run `check`, and `commit "replace fortunes <ids>"`.

## Workflow: roll back

1. Run `node scripts/fortunes.js history` and show the user the list.
2. Once they choose a commit, run `node scripts/fortunes.js restore <commit>`, then `check`, then
   `commit "restore <commit>"`.

Restoring brings back that commit's `config.json` too, so the pool size returns with the fortunes.

## Notes

- Changing `poolSize` reassigns which fortune each ticket gets. That is expected.
- The site falls back to a seeded spread, with Tomba giving plain card meanings, if a fortune file is missing, so a broken
  pool doesn't break the page. Still, never commit a pool that fails `check`.
- To view the site locally, serve it (`npm run serve`). The browser can't fetch the JSON files over
  `file://`.
