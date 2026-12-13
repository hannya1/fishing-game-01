# Mistfall Harbor

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/hannya1/fishing-game-01/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/hannya1/fishing-game-01/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A dawn fishing game in a misty harbor. Aim the golden ripple and charge your
cast, read the bobber (nibbles lie — hook only the bursting BITE! ring), then
wrestle the fish on a tension line: hold to reel, ease off when it runs, and
never let the line snap or go slack. Sell the catch at the dock, buy rods,
lines and lures that change the cast and the fight, and fill a 12-species
catch log across four spots — Reed Shallows, Old Pier, Deep Channel and
Mangrove Bend — from dawn to night. Seven days to earn 1,800 coins and lift
the Harbor Cup.

Built for [make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200).
Plain static files, no network, no libraries — every fish, wave and sound is
drawn and synthesized in code.

## Run

```sh
node serve.ts        # then open http://localhost:8080
```

Hand in (writes game/, screenshots/ and dossier.json to the output dir):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- **Cast** — move the mouse to aim the golden ripple (far water holds rarer
  fish), hold mouse or Space to charge power, release to throw. Landing on
  the ripple is a perfect cast and bites come fast.
- **Hook** — small dips are nibbles; hooking one spooks the fish. Strike only
  when the BITE! ring bursts.
- **Reel** — hold to reel, release to ease off. Fish telegraph RUNNING,
  RESTING, DIVING and SURGING; keep tension in the green zone, out of the
  red snap zone and off the slack floor.
- **Trade** — sell for coins or release for XP. The dock shop sells rods
  (cast distance and control), lines (tension cap) and lures (bite speed and
  rarity). Keys: 1–4 spots, L catch log, B shop, Esc back.
