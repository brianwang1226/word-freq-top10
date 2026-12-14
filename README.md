# Fastest Top-10 Word Frequency Sprint in Node

Entry for the make.fun bounty
[Fastest Top-10 Word Frequency Sprint in Node](https://make.fun/c/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636).

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/brianwang1226/word-freq-top10/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/brianwang1226/word-freq-top10/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Run with `node main.ts`. It reads the one case file in `/input`
(`<id>.in`, lowercase ASCII words separated by whitespace; locally
`$MAKEFUN_INPUT_DIR` instead) and writes `<id>.out` in `/output`
(locally `$MAKEFUN_OUTPUT_DIR`): the ten most frequent words, one
`<word> <count>` per line, count descending then word ascending.

How it stays fast: the file is read once into a Buffer and scanned byte
by byte; a custom open-addressing hash table over typed arrays stores
each distinct word's offset, length and count, so no string is allocated
per occurrence. Hash hits are verified against the actual bytes, and
only the final ten words are materialized as strings.
