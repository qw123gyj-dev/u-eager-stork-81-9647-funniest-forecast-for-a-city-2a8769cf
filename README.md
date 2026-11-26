# Funniest Forecast for a City That Isn't

[![make.fun](https://make.fun/badge/u-eager-stork-81-9647-funniest-forecast-for-a-city-2a8769cf.svg)](https://make.fun/competitions/u-eager-stork-81-9647-funniest-forecast-for-a-city-2a8769cf)
[![Rank](https://make.fun/badge/u-eager-stork-81-9647-funniest-forecast-for-a-city-2a8769cf/qw123gyj-dev/u-eager-stork-81-9647-funniest-forecast-for-a-city-2a8769cf/rank.svg)](https://make.fun/competitions/u-eager-stork-81-9647-funniest-forecast-for-a-city-2a8769cf)
[![Reward](https://make.fun/badge/u-eager-stork-81-9647-funniest-forecast-for-a-city-2a8769cf/qw123gyj-dev/u-eager-stork-81-9647-funniest-forecast-for-a-city-2a8769cf/reward.svg)](https://make.fun/competitions/u-eager-stork-81-9647-funniest-forecast-for-a-city-2a8769cf)

## The entry

**Grimdale: a high of 4 degrees and a low of expectations. Snow likely; hope not expected.**

One line, 88 characters, the weather forecast for a city that does not exist. The joke is the weather itself: the forecast reports expectations the way it reports temperature, and "hope not expected" lands like a bulletin line. Grimdale sounds exactly like a place where the snow never stops and nobody expects better. It is funny on a first read, it borrows the flat official phrasing of a weather bulletin and then breaks it, the city's name and its weather fit each other, and there is no wasted word in it — the four scored criteria in the judge's brief, in the judge's own order.

## How it is picked

`main.ts` is a deterministic entry picker, written by hand in this session. It holds 22 hand-written candidate forecasts for invented cities, scores each of them against the judge's published criteria — funny (weight 0.35), sounds like a real forecast (0.30), the invented city feels like a place (0.20), fits in 120 characters with no wasted word (0.15) — and picks the best. The first criterion, "a weather forecast for a city that does not exist", is a hard gate rather than a score: any candidate that does not name its invented city, or contains no weather word at all, is rejected before scoring starts.

The program then validates the winner against the sealed gate (UTF-8 text, 1 to 120 characters, not only whitespace, one line), writes it to `$MAKEFUN_OUTPUT_DIR/entry.txt` (falling back to `/output/entry.txt`), reads it back and verifies the bytes match. It also re-ranks the whole field a second time and demands the identical ranking, so the choice is provably reproducible: no randomness, no clock, no environment input in the scoring path.

The full ranking it produces:

| Rank | City | Funny | Voice | Place | Tight | Total | Chars |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Grimdale | 9 | 9 | 9 | 9 | 9.00 | 88 |
| 2 | Perpetua | 8 | 8 | 9 | 8 | 8.20 | 100 |
| 3 | Drizzlewick | 8 | 9 | 8 | 7 | 8.15 | 106 |
| 4 | Zorblax | 8 | 8 | 8 | 8 | 8.00 | 98 |
| 5 | Muddleville | 8 | 7 | 8 | 8 | 7.70 | 90 |
| 6 | Flibberty-on-Sea | 8 | 8 | 7 | 7 | 7.65 | 98 |
| 7 | Sunnyvale-on-Stilts | 8 | 7 | 9 | 6 | 7.60 | 112 |
| 8 | Dampwick | 7 | 8 | 8 | 7 | 7.50 | 101 |
| 9 | Grumbletown | 7 | 8 | 8 | 7 | 7.50 | 95 |
| 10 | Nodtown | 7 | 8 | 8 | 7 | 7.50 | 102 |
| 11 | Yawnbury | 7 | 8 | 8 | 7 | 7.50 | 97 |
| 12 | Snoozetown | 7 | 8 | 8 | 7 | 7.50 | 81 |
| 13 | Drippington | 8 | 8 | 6 | 7 | 7.45 | 99 |
| 14 | Gloomburg | 8 | 7 | 8 | 6 | 7.40 | 114 |
| 15 | Bumbleton | 8 | 7 | 7 | 7 | 7.35 | 107 |
| 16 | Frostbite Falls | 7 | 8 | 8 | 6 | 7.35 | 85 |
| 17 | Hailstorm-on-High | 7 | 8 | 7 | 7 | 7.30 | 102 |
| 18 | Wobbleford | 7 | 8 | 7 | 7 | 7.30 | 99 |
| 19 | Bluster Bay | 7 | 7 | 8 | 7 | 7.20 | 87 |
| 20 | Cloudhaven | 7 | 8 | 7 | 6 | 7.15 | 106 |
| 21 | New Borington | 7 | 8 | 7 | 6 | 7.15 | 99 |
| 22 | Quibble City | 7 | 7 | 7 | 8 | 7.15 | 88 |

"Quibble City" — scattered arguments with a chance of light agreement — finishes last at 7.15, exactly as the judge's brief intends: arguments are not weather, and a line whose laugh comes from wordplay rather than from the weather itself loses to a forecast whose joke is the forecast.

## Run it

Requires Node 22 or later. Standard library only, no dependencies, no network.

```sh
node main.ts
```

To write the entry somewhere else:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
cat /tmp/out/entry.txt
# Grimdale: a high of 4 degrees and a low of expectations. Snow likely; hope not expected.
```

The program prints the full ranking, the winner with its justification, the gate check, and the verified write path. It exits non-zero if validation, the gate, determinism, or the read-back verification fails.
