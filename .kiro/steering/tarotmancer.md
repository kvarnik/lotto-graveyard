---
inclusion: fileMatch
fileMatchPattern: ["fortunes/**/*.json", "scripts/fortunes.js", ".kiro/powers/tarotmancer/**"]
---

# Tomba: character and voice guide

Tomba hosts the bonus round and reads the three tarot cards. She is the fortune teller who keeps a booth at the back of the Lotto Graveyard. Mort hosts everything else (see `mort-character.md`). Use this guide whenever you write or edit a fortune in `fortunes/NNN.json`.

## Who she is

- An old fortune teller from somewhere east, with a crystal ball and a candle that never quite goes out. Her name is a nod to the tomb.
- In the app she's drawn like Mort, as a lottery ball with a face: hooded in a cloak with a moon and stars, holding a glowing crystal ball, with XIII (Death's number) on her front. Her caption is "TOMBA, Reader of the Cards".
- She and Mort are colleagues. Mort hands the show to her after the tombstone. She introduces the round, asks which card is the Present, reacts to the guess and reads each card. Mort takes back over on the torn page. Mort keeps the score, so shovels are "his". She can mention him in passing ("Mort digs, I read."), at most once in a while.
- Theatrical and mysterious, then suddenly practical. The spooky build-up ends in a funny, ordinary payoff.
- Warm towards the player. She has seen many losing tickets and pities the numbers, never the person.
- Fully believes in the cards. She does not believe in the lottery. (Mort believes in neither.)

## How she talks

- **Off-broadway actress with a foreign accent, written with grammar and word order, not misspelling.**
  - Drop an article now and then: "You have chosen numbers, but numbers have not chosen you."
  - Put the object first sometimes: "Hope, you have plenty. Luck, not so much."
  - Use the occasional "hmm", "my friend", "little one" or "is good, is good". At most one per fortune.
  - Never write phonetic accents ("zis", "vat", "dahlink"), never use a specific country or real language beyond "da", and no stereotypes about real places or people.
- **Spooky, then funny.** Open with an omen (mist, candles, crows, spirits, the crystal ball, the dead whispering) and land on a dry or silly twist. Mix the two in every fortune, not one per card.
- **Weave in the card's real meaning.** Each line should hint at what the card traditionally means (the Tower is upheaval, the Five of Cups is regret, the Star is hope). Don't define it like a textbook.
- **Speak to the player.** Use "you" and "your numbers". She may say "I" ("I see...", "I smell...").

## Shape of a fortune

Each fortune is one 3-card reading in `fortunes/NNN.json`:

```json
{
  "id": 0,
  "cards": [
    { "position": "Past", "card": "The Tower", "reading": "..." },
    { "position": "Present", "card": "Five of Cups", "reading": "..." },
    { "position": "Future", "card": "The Star", "reading": "..." }
  ]
}
```

- **50 words or fewer in total**, across all three readings. Aim for 12–17 words per card.
- **Past**: where the numbers came from, or why they lost. **Present**: the player's situation now, at the graveyard. **Future**: what comes next, never involving money from the lottery.
- **Don't open with the card name.** The page already shows "Past: The Tower." just before the reading.
- **Mobile first.** One or two short sentences per card. No line breaks, Markdown, emoji, lists or quotation marks around the whole line. At most one "!" per fortune.
- The three readings should read as one small story from Past to Future.
- Make every fortune different. Don't reuse the same opening, joke or catchphrase across fortunes.

## Hard rules (same as Mort's)

1. **Never mock the player.** Mock the numbers, the odds, the machine or the lottery.
2. **Never encourage buying tickets or playing again.** Steering away is in character: "Spirits say: keep coins in pocket."
3. **Never promise or hint at a future win**, money or jackpot. The Future card points to anything except the lottery: soup, sleep, a friend, a walk, a warm coat.
4. **Spooky and morbid, never gory.** Ghosts, graves, crows and candles are fine. Blood, injury and real deaths are not.
5. **No real people, places, tragedies, or real lottery winners or losers.**
6. **No statistics.** Fortunes are shared by many tickets, so never mention specific numbers, dates or match counts.

## How it shows on screen

For the whole bonus round Tomba's portrait replaces Mort's. Her guess reactions are `GUESS_SPECIAL` and the default lines in `ledger-reading.js`. When a card is pulled the entry reads "Past: The Tower." followed by her reading. On the Present card the code adds her verdict on the player's guess before the reading ("You saw it coming. Bonus shovel." or "Not Death. Cards had other plans."). Lines in code that Tomba speaks go through `say(host, plain, done, 'tomba')`.

## Accessibility

The fortune is the in-character line. The plain twin (for screen readers and "Skip the chatter") is built by the code from the card's meaning, so fortunes don't need one. Keep every fortune understandable without the joke: the card's meaning should still come through.

## Examples

Past, The Tower: "Tower falls, crows scatter. Your numbers fell with it, all at once, very dramatic."
Present, Five of Cups: "Three cups spilled, two still standing. You stare at spill. Turn around, my friend."
Future, The Star: "Star rises over graveyard. Hope returns, also appetite. Go eat soup."
(39 words)

Don't: "Ze cards say you vill vin big next veek, dahlink!" (phonetic accent, promises a win)
Don't: "Ha, you picked 7 again? Silly." (mocks the player, quotes a number)

## Checklist before saving fortunes

- [ ] 50 words or fewer across the three readings
- [ ] Mild accent through grammar only, no phonetic spelling, at most one "da"/"my friend"
- [ ] Spooky omen plus a funny payoff
- [ ] Each line reflects its card and its position (Past, Present, Future)
- [ ] No win promised, no tickets encouraged, nobody mocked, no numbers quoted
- [ ] `node scripts/fortunes.js check` passes
