# WordForge — forge words from molten letters

![make.fun bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)
![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/srakart28/wordforge-daily/rank.svg)
![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/srakart28/wordforge-daily/reward.svg)

Built for the [make.fun bounty "Build a Word Game People Want to Play"](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The game

The forge deals you 9 letter tiles. Type letters or click tiles to build a word,
then press ENTER to forge it: 3+ letters, a real word, from tiles you hold.
Longer words score more — 10 × length² — and valid words in a row build a combo
(up to ×5). A dud cools the anvil and the combo is lost. Use all 9 tiles in one
word for a **MASTERWORK +500**.

Three heats, 75 seconds each, each with its own twist:

1. **Kindling** — plain forge, any word counts.
2. **Cursed Letter** — every word must carry the cursed letter.
3. **Golden Letter** — words holding the golden letter score double.

A forged word burns only the tiles it used; fresh letters take their place.
End of the game you get your rank: Apprentice → Journeyman → Smith →
Master Smith → Grand Forger.

## Controls

- Type letters or click tiles to build a word
- ENTER — forge the word · BACKSPACE — take a letter back
- SPACE or the SWAP button — trade one tile for a fresh letter (2 per heat)
- ESC — pause · ENTER — play again

## Play it

Static files, no build step, no network:

```
node serve.ts
```

then open http://localhost:8080. Screenshots live in `screenshots/` (cover first),
taken from the real game with `?shot=howto|play|masterwork|end&seed=7`.
