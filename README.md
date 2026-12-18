# PARCEL & POSTMARK — a sorting-office card duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/renprayoga/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/renprayoga/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A complete, original **card game** that runs offline in a desktop browser from
static files — entered in the make.fun bounty
[Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

You are the junior sorter on the night shift. Across the table sits the
**Postmaster General**, keeper of the undelivered. Spend your growing purse of
stamps to deliver parcels down three routes — ▲ Rail, ● River, ◆ Sky (■ Road
parcels go anywhere) — and drop his office from ❤ 26 to zero before he buries
yours under returned mail.

## The signature mechanic: sorting combos

Order is a weapon. Deliver two parcels of the same route in a row and the pile
is **SORTED!** — refund 1 stamp, chain it for more. Stand three *different*
routes on your side and the **FULL CIRCUIT** lights up: every parcel gains +2
power. Every hand asks the same delicious question: play the strong card now,
or sort the tidy pile first and afford both?

Around it: 18 parcel kinds with readable cost / power / guard and keywords —
**Express** (strikes at once), **Insured** (first hit absorbed), **Fragile**
(breaks after striking), **Priority** (draw), **Return to Sender** (bounce),
**Heavy** (splash), **Mend**, **Refund** — a telegraphed **intent panel** so the
Postmaster's plan can be read and countered, fatigue when the mail sack empties,
stamp-slam sound effects, and win/loss verdict stamps.

## Play

- Mouse: click a card, click a glowing route slot, click a green parcel to strike.
- Keys: `1–8` pick a card, `Q/W/E` deliver to Rail/River/Sky, `Space` end turn,
  `H` rules, `M` mute, `R` restart.
- Locally: `node serve.ts`, then open the printed localhost address.
  The game itself is plain static files under `game/` — no network, no build step.

## Layout

- `game/index.html` + `game/css/table.css` — the sorting-office table.
- `game/js/cards.js` — the 18-parcel pool and deck recipe.
- `game/js/engine.js` — turns, stamps, combos, combat, Postmaster AI + intent.
- `game/js/render.js` — table, hands, lanes, title and verdict screens.
- `game/js/audio.js` — WebAudio stamp slams and chimes, no audio files.
- `game/js/main.js` — input, turn flow, staged screenshot states.
- `main.ts` — hand-in: copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` via `vendor/makefun-game.ts` (kit file, unchanged).
- `screenshots/` — title, mid-duel table, win and loss screens, real renders.

## License

MIT — see `LICENSE`.
