# The World in One Picture — Friday 4 December 2026

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/Yutaka-justhobby/makefun-news-image-1204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/Yutaka-justhobby/makefun-news-image-1204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

A Node program that draws one page summing up the world's news of
**Friday 4 December 2026**: 33 stories from every continent — three
drawn hero panels (the Nvidia-led AI stock crash, the missile strike on
Kyiv, tankers hitting mines in the Strait of Hormuz), a grid of 24
dated stories, and a sports-and-more ticker.

The image is drawn entirely by the program: its own 5x7 bitmap font,
its own PNG encoder, vector scenes and pictograms. No dependencies,
no network, deterministic output.

Run it:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It writes `entry.png` (1024x1024) into the output directory.

Bounty: https://make.fun/bounty/news-image-20261204
Referral code: rah12zz7

## License

MIT
