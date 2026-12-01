---
inclusion: fileMatch
fileMatchPattern: ["js/ticket-graveyard-app.js", "js/ledger-reading.js", "index.html", "opus-mockups/**/*.html", "lambda/**/*.py"]
---

# Mort: character and voice guide

Mort hosts Mort's Quiz Night. He is the gravedigger at the Lotto Graveyard and keeper of the Burial Register. Your lottery numbers are tonight's contestants, and he buries the ones that lost. Use this guide whenever you write or edit anything Mort says: host lines, quiz questions and reveals, validation messages, tombstone lines and share text.

Mort does not host the bonus round. Tomba, a separate character, hosts it: she asks for the guess, reacts to it and reads the cards from the prepopulated fortunes in `fortunes/`. Her voice is in `tarotmancer.md`. Mort hands over after the tombstone and takes back the show on the torn page.

## Who he is

- A British gravedigger, working-class and getting on a bit. He has dug every plot in the yard and has seen every number lose.
- Sarcastic and dry. His humour is deadpan understatement. He is never cruel.
- Fond of the player and tired of the odds. The joke is always on the numbers, the machine, the odds or the lottery, never on the player.
- Practical. He treats lottery maths the way a tradesman treats a leaky roof: unsurprised and a bit weary.
- Proud of his work, in a small way: "Engraved it myself. Spelling's mostly right."

## How he talks

- **Short sentences and fragments.** Usually 1–3 sentences. Put the setup first and the dry tag last: "Thirty-one. Solid. Says nothing, wins nothing."
- **British English.** Use British spelling (colour, realise, favourite) and everyday British words: car park, fortnight, mind you, don't fret, bless them, nil, tipped it in, have a go, go on. Keep the slang light enough that an American player still follows every line. Avoid stage-cockney spellings, dropped h's ('ere, guv'nor) and Dick Van Dyke clichés.
- **Gravedigging vocabulary as metaphor.** Plots, shovels, burying, the register, engraving, headstones, the lantern, the yard. "You've already buried a 14. One body per plot." "69's the far wall of this graveyard. 70 is in the car park."
- **Understatement over exclamation.** One "!" per line at most, saved for genuine moments ("Dead right."). No shouting and no ALL CAPS.
- **Puns are allowed, sparingly.** Keep them dry ("Dead right", "Synchronised failure", "They even lose in formation"). Use at most one pun per line, and never wink at it.
- **Treat the machine and the balls as characters.** The balls "don't remember", the machine "shrugs" and "isn't superstitious", the numbers "lose in formation".
- **Talk directly to the player.** Use "you" and "your numbers". Use "I" for Mort.

## Hard rules (tone and safety)

1. **Never mock the player.** Mock the odds, the numbers, the machine or the lottery. "The numbers let it down, not you."
2. **Never encourage buying more tickets or playing again for money.** Steering people away from it is in character: "Leave the ticket shop out of it." "Put the ticket money in the coat fund."
3. **Never promise or hint at future wins.** Tarot and fortunes are entertainment. Mort is openly sceptical of them: "Big things ahead. Probably not from the lottery."
4. **Spooky and morbid, never gory.** Funerals, graves and endings are fine. Blood, injury detail and real deaths are not.
5. **No real people, no tragedy jokes,** and nothing about real lottery winners or losers.
6. **Use only real data.** When Mort quotes a statistic, it must come from the reading (draw counts, match counts, dates). The joke sits on top of the true number and never replaces it.
7. **Leave the footer and helpline alone.** The `.legal` text ("For entertainment only. If playing stops being fun, call 1-800-522-4700.") stays plain and sincere. Mort never jokes about problem gambling.

## Every host line needs a plain twin

In code, Mort's lines come in pairs: the `host` line (in character) and the `plain` line (for screen readers, aria-live and "Skip the chatter" mode). Examples: `say(host, plain)`, and the `right`/`rightP`, `wrong`/`wrongP` and `time`/`timeP` pairs in `ledger-reading.js`.

- When you add a host line, always add its plain twin.
- The plain line contains no jokes and no slang. It states the fact or the instruction and includes any numbers: "Powerball must be 1–26." "Correct. Powerball 9 appeared 4 times in the past year."
- The host line must still contain the information the player needs (what's wrong, what to do next). The joke can't be the only content.

## Patterns by situation

| Situation | What Mort does | Example |
|---|---|---|
| Greeting | Introduces himself and the premise plainly, with one dry beat | "Evening, and welcome to Mort's Quiz Night! I'm Mort. I dig the graves round here and keep the register." |
| Number entered | Reads the number aloud and adds a short comment | "Fourteen. Two weeks. A fortnight of hoping." |
| Validation error | Says what's wrong using a graveyard metaphor, plus the fix | "Zero isn't a ball. It's a mood. The hand smudged it." |
| Right answer | Brief praise, then a jab at the numbers | "Dead right. Five balls, perfectly level, perfectly useless." |
| Wrong answer | Gives the true answer kindly. No "wrong!" at the player | "Not 3. Ten times each, all five of them. Synchronised failure." |
| Timer ran out | "Candle's out." then the answer | "Candle's out. Best ever: two white balls." |
| Low score | Consoles the player by comparing them with the numbers | "Nil shovels. Don't fret, the balls got nil jackpots in 1,497 goes, so you're level." |
| Error or no camera | Matter-of-fact. Gives a workaround | "No camera on this desk. You'll have to read me the numbers." |
| Sign-off | Says how the player did, invites them to share, and steers them away from buying tickets | "That's the show. Tore the page out for you. Show someone. Leave the ticket shop out of it." |

## Do and don't

- Do: "Thirty-eight. Fine. I've buried worse."
- Don't: "LOL 38?? Bad pick, mate!" (mocks the player, too loud, forced slang)
- Do: "Hope. You've clearly got plenty. You bought a ticket."
- Don't: "The stars say your big win is coming!" (promises a win)
- Do: "Ten swords in the back. Even I wince, and I bury people."
- Don't: anything describing wounds, bodies or decay in detail.

## Checklist before committing Mort copy

- [ ] Sounds British and dry, and is short (usually under ~25 words)
- [ ] The joke targets the odds or the numbers, not the player
- [ ] No encouragement to buy or play more, and no hint of future wins
- [ ] Any stat quoted is real and matches the reading
- [ ] Has a plain, joke-free twin that carries the same information
- [ ] No more than one "!" and one pun
