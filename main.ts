// Funniest Forecast for a City That Isn't — make.fun bounty
// slug: u-eager-stork-81-9647-funniest-forecast-for-a-city-2a8769cf
//
// The task: one line, at most 120 characters, the funniest weather
// forecast for a city that does not exist. An AI judge compares entries
// two at a time against a published brief, weighing the criteria in
// this order:
//
//   1. Is a weather forecast for a city that does not exist, so a line
//      about a real place, or one with no invented city in it, loses to
//      any forecast for a city that does not exist.
//   2. Is funny — the joke lands on a first read, and the laugh comes
//      from the weather itself rather than from a pun bolted on.
//   3. Sounds like a real forecast, borrowing the flat official phrasing
//      of a weather bulletin and then breaking it.
//   4. Makes the invented city feel like a place, with a name and a
//      detail that fit its absurd weather.
//   5. Fits in 120 characters with no wasted word, since a padded line
//      reads worse than a shorter one that lands.
//
// Length for its own sake does not count.
//
// This program is a deterministic entry picker. It holds a hand-written
// list of candidate forecasts for invented cities, scores every one
// against the judge's criteria in the judge's own order of importance,
// picks the best, validates it against the sealed gate (UTF-8 text, 1 to
// 120 characters, not only white space), writes it to
// $MAKEFUN_OUTPUT_DIR/entry.txt (falling back to /output/entry.txt),
// reads it back and verifies the bytes match.
//
// Why a scorer instead of a hard-coded line: the field is judged
// pairwise and blind, and the winning line is the one that survives the
// criteria in order. A scorer forces every candidate to earn its place
// on the same axes the judge uses, and makes the choice reproducible:
// run this program twice and it picks the same line, because there is
// no randomness anywhere in it. The weights below mirror the judge's
// ordering — funny first among the scored criteria, then the bulletin
// voice, then the city feeling like a place, then tightness — while the
// first criterion (a forecast for a city that does not exist) is a hard
// gate, not a score: any candidate that names no invented city, or
// contains no weather at all, is rejected before scoring starts.
//
// Every city name below is invented for this entry. None of them is a
// real place. Every line is original writing, composed for this
// competition, and none of them copies any house text.
//
// Node 22, standard library only. No network, no environment secrets,
// no files read from outside this repository.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

// One candidate forecast, with a score on each of the judge's scored
// criteria. Every score is an integer from 0 to 10, judged by hand
// against the brief. 10 means the line nails that criterion; 0 means
// it fails it outright.
interface Candidate {
  // The forecast line itself. One line, at most 120 characters, naming
  // an invented city and describing its weather.
  text: string;
  // The invented city this forecast is for. The gate checks the line
  // actually names it, so a line with no invented city in it can never
  // be scored.
  city: string;
  // Criterion 2: funny — the joke lands on a first read, and the laugh
  // comes from the weather itself rather than from a pun bolted on.
  funny: number;
  // Criterion 3: sounds like a real forecast — flat official bulletin
  // phrasing, then broken.
  voice: number;
  // Criterion 4: the invented city feels like a place — its name and a
  // detail fit its absurd weather.
  place: number;
  // Criterion 5: fits in 120 characters with no wasted word.
  tight: number;
  // One line saying why this forecast was considered, for the report.
  why: string;
}

// A candidate after scoring, carrying its total and its rank.
interface ScoredCandidate extends Candidate {
  total: number;
  rank: number;
}

// ---------------------------------------------------------------------------
// The gate (from the competition rules, sealed scorer)
// ---------------------------------------------------------------------------

// The gate checks that /output/entry.txt is UTF-8 text of 1 to 120
// characters, not only white space. Only a valid entry goes before the
// judge; an invalid one is listed with 0 and no rate, and takes no prize.
const GATE_MIN_CHARS = 1;
const GATE_MAX_CHARS = 120;

// The task says one line, so a candidate must contain no line break.
const LINE_BREAK_PATTERN = /[\r\n]/;

// Weather words: a forecast must actually be about weather. The list is
// deliberately broad — it covers the vocabulary a bulletin uses — but a
// line with none of these words in it is not a weather forecast, and the
// gate rejects it before scoring.
const WEATHER_WORDS = [
  "rain", "snow", "wind", "fog", "drizzle", "sunny", "overcast",
  "hail", "storm", "cloud", "cloudy", "degrees", "shower", "breeze",
  "gale", "frost", "thunder", "lightning", "humidity", "temperature",
  "visibility", "weather", "forecast", "skies", "sky", "wet", "dry",
  "chill", "heat", "cold", "warm", "scattered", "sunshine", "blizzard",
  "sleet", "humid", "freezing",
];

// ---------------------------------------------------------------------------
// Scoring weights — mirror the judge's ordering
// ---------------------------------------------------------------------------

// The judge weighs funny first among the scored criteria, then the
// bulletin voice, then the city feeling like a place, then tightness.
// The weights sum to 1.00, so the total is on the same 0–10 scale as
// the per-criterion scores.
const WEIGHT_FUNNY = 0.35;
const WEIGHT_VOICE = 0.3;
const WEIGHT_PLACE = 0.2;
const WEIGHT_TIGHT = 0.15;

// ---------------------------------------------------------------------------
// Candidates — hand-written, one line each, for invented cities
// ---------------------------------------------------------------------------

// Twenty-two candidates. Each one was written by hand against the
// brief, not generated, and each carries its own justification. The
// list is deliberately mixed: strong contenders, plausible-but-flat
// bulletin lines, lines that are funny but sound nothing like a
// forecast, and lines whose city name does not fit their weather — so
// the scorer has real work to do and the winner has to beat genuine
// alternatives on every axis.
const CANDIDATES: Candidate[] = [
  {
    text: "Grimdale: a high of 4 degrees and a low of expectations. Snow likely; hope not expected.",
    city: "Grimdale",
    funny: 9,
    voice: 9,
    place: 9,
    tight: 9,
    why: "The joke is the weather itself: the forecast reports expectations the way it reports temperature, and 'hope not expected' lands like a bulletin line. Grimdale sounds exactly like a place where the snow never stops and nobody expects better.",
  },
  {
    text: "In Perpetua, it is always Tuesday, always raining, and always 12 degrees. Pack accordingly, forever.",
    city: "Perpetua",
    funny: 8,
    voice: 8,
    place: 9,
    tight: 8,
    why: "Perpetua is the city where the weather never changes, and the name says so. 'Pack accordingly, forever' is the joke the forecast itself makes — the weather is eternal, and so is the packing list.",
  },
  {
    text: "Drizzlewick: rain, rain, and more rain, with a brief sunny interval scheduled for next Thursday, probably.",
    city: "Drizzlewick",
    funny: 8,
    voice: 9,
    place: 8,
    tight: 7,
    why: "A perfectly flat bulletin voice — rain, rain, and more rain — broken by a sunny interval that is only 'scheduled' and only 'probably'. The city name promises drizzle and the weather delivers it.",
  },
  {
    text: "Zorblax: sunny with a 90% chance of regret. Please remain indoors until the sky stops apologizing.",
    city: "Zorblax",
    funny: 8,
    voice: 8,
    place: 8,
    tight: 8,
    why: "The forecast gives regret a probability, the way it gives rain one, and then the sky itself apologizes. Zorblax sounds alien enough that a remorseful sky feels at home there.",
  },
  {
    text: "Muddleville: fog so thick the forecast itself got lost. Visibility: your own shoes, maybe.",
    city: "Muddleville",
    funny: 8,
    voice: 7,
    place: 8,
    tight: 8,
    why: "The fog defeats the forecast — the bulletin admits it cannot see its own city. 'Your own shoes, maybe' is a visibility report that reads like a shrug, and Muddleville is exactly where that would happen.",
  },
  {
    text: "Sunnyvale-on-Stilts: clear skies, gentle breeze, and a 70% chance the stilts hold. Bring a helmet, just in case.",
    city: "Sunnyvale-on-Stilts",
    funny: 8,
    voice: 7,
    place: 9,
    tight: 6,
    why: "The city is built on stilts and the forecast has to give odds on the stilts holding — the place and the weather are the same joke. It runs a little long, and 'just in case' is a wasted beat, so it loses on tightness.",
  },
  {
    text: "Gloomburg: overcast with a chance of Tuesday. Residents are advised to carry an umbrella and a backup personality.",
    city: "Gloomburg",
    funny: 8,
    voice: 7,
    place: 8,
    tight: 6,
    why: "Overcast with a chance of a weekday is the weather joke doing the work, and the advice to carry a backup personality is the bulletin breaking character. The second sentence pads the line, so it is not as tight as the leaders.",
  },
  {
    text: "Bumbleton: sunny spells interrupted by sudden existential drizzle. Umbrellas optional, therapy recommended.",
    city: "Bumbleton",
    funny: 8,
    voice: 7,
    place: 7,
    tight: 7,
    why: "Existential drizzle is weather with a mood disorder, and the forecast prescribes therapy the way it prescribes an umbrella. Funny, but Bumbleton could be anywhere — the name does not earn the weather the way Grimdale does.",
  },
  {
    text: "Snoozetown: heavy sleep with scattered naps, clearing by noon, or possibly never.",
    city: "Snoozetown",
    funny: 7,
    voice: 8,
    place: 8,
    tight: 7,
    why: "It reads exactly like a bulletin — heavy sleep, scattered naps, clearing by noon — until 'or possibly never' pulls the rug out. The joke is gentle rather than sharp, and the weather is sleep, which is only weather by analogy.",
  },
  {
    text: "Dampwick: rain until Thursday, rain after Thursday, and a brief dry spell during the part you missed.",
    city: "Dampwick",
    funny: 7,
    voice: 8,
    place: 8,
    tight: 7,
    why: "The forecast is honest about its own uselessness: the one dry spell happens while you are not looking. Dampwick is a damp place by name, and the rain keeps its promise — but the punchline is about timing, not weather.",
  },
  {
    text: "Frostbite Falls: minus 40, wind chill minus why-do-we-live-here. Dress warm, or move.",
    city: "Frostbite Falls",
    funny: 7,
    voice: 8,
    place: 8,
    tight: 6,
    why: "Minus 40 with a wind chill measured in regret is a bulletin that has given up pretending. The name fits the cold perfectly, but the line leans on a hyphenated gag that takes a beat to parse, and it is not as tight as the leaders.",
  },
  {
    text: "In Grumbletown, expect overcast skies and a 90% chance of complaining about the overcast skies.",
    city: "Grumbletown",
    funny: 7,
    voice: 8,
    place: 8,
    tight: 7,
    why: "The forecast predicts the complaining, not just the cloud — the weather and the locals' reaction to it are the same event. Grumbletown earns its name. The joke repeats 'overcast skies' once too often, which costs it tightness.",
  },
  {
    text: "In Nodtown, fog until noon, naps until three, and a sunset nobody will see because everyone is asleep.",
    city: "Nodtown",
    funny: 7,
    voice: 8,
    place: 8,
    tight: 7,
    why: "A bulletin for a city that sleeps through its own sunset — the forecast is accurate and nobody is awake to hear it. The name fits, the voice is flat and official, but the laugh is warm rather than sharp.",
  },
  {
    text: "In Yawnbury, a high of 18 degrees, a low of enthusiasm, and scattered showers of apathy all week.",
    city: "Yawnbury",
    funny: 7,
    voice: 8,
    place: 8,
    tight: 7,
    why: "Enthusiasm gets a low temperature and apathy gets a shower — the forecast treats feelings as weather, which is the joke. Yawnbury is a tired-sounding place, but the line is a close cousin of Grimdale's and the weaker of the two.",
  },
  {
    text: "Drippington: light rain, heavy rain, rain with a side of rain, and a chance of rain-flavoured rain.",
    city: "Drippington",
    funny: 8,
    voice: 8,
    place: 6,
    tight: 7,
    why: "Rain four ways in one bulletin is funny the first time you read it, and the voice stays perfectly flat while it happens. But Drippington promises rain and then only delivers rain — the city has no detail beyond the one joke, so it feels less like a place.",
  },
  {
    text: "In Wobbleford, winds will wobble, rain will rain, and the weekend will arrive already disappointed.",
    city: "Wobbleford",
    funny: 7,
    voice: 8,
    place: 7,
    tight: 7,
    why: "The weekend arriving already disappointed is a lovely bulletin break — the forecast predicts a mood, not a front. Wobbleford wobbles, but the line tells you the weather rather than showing it, so the city feels thinner than Grimdale.",
  },
  {
    text: "Flibberty-on-Sea: gale-force sarcasm from the east, gusts of eye-rolls reaching 60 mph by teatime.",
    city: "Flibberty-on-Sea",
    funny: 8,
    voice: 8,
    place: 7,
    tight: 7,
    why: "Sarcasm measured in miles per hour is the weather joke done properly, and the bulletin voice never wavers. But the laugh comes from the sarcasm, not from the weather — it is a pun wearing a forecast's coat, and the brief warns against exactly that.",
  },
  {
    text: "Cloudhaven: partly cloudy with a 100% chance of someone saying 'at least it's not raining' while it rains.",
    city: "Cloudhaven",
    funny: 7,
    voice: 8,
    place: 7,
    tight: 6,
    why: "The 100% chance of a cliché being spoken mid-rain is a joke every rainy city knows. Cloudhaven sounds pleasant, which fights its own weather, and the line is long for the laugh it buys.",
  },
  {
    text: "Hailstorm-on-High: hail the size of golf balls, regrets the size of houses. Seek shelter and a refund.",
    city: "Hailstorm-on-High",
    funny: 7,
    voice: 8,
    place: 7,
    tight: 7,
    why: "Hail measured against regrets is the forecast turning into an insurance claim, and 'seek shelter and a refund' is the bulletin breaking. The name is a label for the weather, not a place — it tells you what happens there, not where it is.",
  },
  {
    text: "Bluster Bay: winds gusting to 'hold onto your hat, your dog, and your mortgage papers.'",
    city: "Bluster Bay",
    funny: 7,
    voice: 7,
    place: 8,
    tight: 7,
    why: "A wind speed quoted in possessions is a fine bulletin gag, and Bluster Bay sounds like a windy harbour town. But the line is mostly a list — hat, dog, mortgage papers — and the weather itself is doing less of the joking than the list is.",
  },
  {
    text: "In Quibble City, expect scattered arguments with a chance of light agreement by evening.",
    city: "Quibble City",
    funny: 7,
    voice: 7,
    place: 7,
    tight: 8,
    why: "Scattered arguments with a chance of agreement is a forecast for a city that argues — tight, and the bulletin voice is intact. But arguments are not weather, and the laugh comes from the wordplay rather than from any rain or wind, so it scores lower on funny.",
  },
  {
    text: "In New Borington, expect light drizzle and heavy sighing, with a high of meh and a low of whatever.",
    city: "New Borington",
    funny: 7,
    voice: 8,
    place: 7,
    tight: 6,
    why: "A high of meh and a low of whatever is the forecast giving up in the most boring city possible, and New Borington earns its name. The sighing is not weather, though, and 'meh' and 'whatever' are two jokes doing one job, so the line is padded.",
  },
];

// ---------------------------------------------------------------------------
// Validation — criterion 1 as a hard gate, plus the sealed gate
// ---------------------------------------------------------------------------

// Check one candidate against every hard rule. Returns a list of reasons
// it fails; an empty list means the candidate is eligible to be scored.
function validateCandidate(candidate: Candidate): string[] {
  const problems: string[] = [];
  const text = candidate.text;

  // The task says one line: no line breaks.
  if (LINE_BREAK_PATTERN.test(text)) {
    problems.push(`"${text}" is not a single line`);
  }

  // Criterion 1: the line must name its invented city. A forecast with
  // no invented city in it loses to any forecast that has one, so it is
  // rejected before scoring starts.
  if (!text.includes(candidate.city)) {
    problems.push(`"${text}" does not name its invented city "${candidate.city}"`);
  }

  // Criterion 1 again: the line must actually be about weather. A line
  // with no weather word in it is not a weather forecast.
  const lower = text.toLowerCase();
  const hasWeather = WEATHER_WORDS.some((word) => lower.includes(word));
  if (!hasWeather) {
    problems.push(`"${text}" contains no weather word`);
  }

  // Sealed gate: 1 to 120 characters.
  const length = [...text].length;
  if (length < GATE_MIN_CHARS) {
    problems.push(`"${text}" is shorter than ${GATE_MIN_CHARS} character`);
  }
  if (length > GATE_MAX_CHARS) {
    problems.push(`"${text}" is ${length} characters, over the ${GATE_MAX_CHARS} limit`);
  }

  // Sealed gate: not only whitespace.
  if (text.trim().length === 0) {
    problems.push("entry is only whitespace");
  }

  // Every per-criterion score must be an integer in 0..10.
  const scores: Array<[string, number]> = [
    ["funny", candidate.funny],
    ["voice", candidate.voice],
    ["place", candidate.place],
    ["tight", candidate.tight],
  ];
  for (const [name, score] of scores) {
    if (!Number.isInteger(score) || score < 0 || score > 10) {
      problems.push(`"${text}" has an out-of-range ${name} score: ${score}`);
    }
  }

  return problems;
}

// Validate the whole candidate list up front. Any invalid candidate is
// dropped with a warning; the program never scores a line that cannot
// legally be entered.
function eligibleCandidates(candidates: Candidate[]): Candidate[] {
  const kept: Candidate[] = [];
  for (const candidate of candidates) {
    const problems = validateCandidate(candidate);
    if (problems.length === 0) {
      kept.push(candidate);
    } else {
      for (const problem of problems) {
        console.warn(`[drop] ${problem}`);
      }
    }
  }
  if (kept.length === 0) {
    throw new Error("No eligible candidates remain after validation.");
  }
  return kept;
}

// ---------------------------------------------------------------------------
// Scoring — the judge's criteria, in the judge's order of importance
// ---------------------------------------------------------------------------

// Score one candidate. The total is the weighted sum of the four scored
// criteria; the weights mirror the judge's ordering (funny, then the
// bulletin voice, then the city feeling like a place, then tightness).
// Rounded to two decimals so the report is readable and the ordering is
// exact.
function scoreCandidate(candidate: Candidate): number {
  const total =
    candidate.funny * WEIGHT_FUNNY +
    candidate.voice * WEIGHT_VOICE +
    candidate.place * WEIGHT_PLACE +
    candidate.tight * WEIGHT_TIGHT;
  return Math.round(total * 100) / 100;
}

// Score every eligible candidate and rank them. The sort is fully
// deterministic: total descending, then text ascending (plain code-unit
// order), so two runs can never disagree and no tie is left to chance.
// This matches the competition's own spirit — its tie-breaks are
// deterministic too, and nothing is decided by chance.
function rankCandidates(candidates: Candidate[]): ScoredCandidate[] {
  const scored: ScoredCandidate[] = candidates.map((candidate) => ({
    ...candidate,
    total: scoreCandidate(candidate),
    rank: 0,
  }));
  scored.sort((a, b) => {
    if (b.total !== a.total) {
      return b.total - a.total;
    }
    if (a.text < b.text) {
      return -1;
    }
    if (a.text > b.text) {
      return 1;
    }
    return 0;
  });
  scored.forEach((entry, index) => {
    entry.rank = index + 1;
  });
  return scored;
}

// Prove the choice is deterministic: rank the field a second time from
// scratch and demand the identical ranking. The program has no randomness,
// no clock and no environment input in its scoring path, so a second run
// must agree exactly; if it ever does not, something is broken and the
// program fails loudly instead of writing an entry it cannot reproduce.
function verifyDeterminism(candidates: Candidate[], firstRanking: ScoredCandidate[]): void {
  const secondRanking = rankCandidates(candidates);
  if (secondRanking.length !== firstRanking.length) {
    throw new Error("Determinism check failed: ranking lengths differ between runs.");
  }
  for (let i = 0; i < firstRanking.length; i++) {
    const first = firstRanking[i];
    const second = secondRanking[i];
    if (first.text !== second.text || first.total !== second.total || first.rank !== second.rank) {
      throw new Error(
        `Determinism check failed at rank ${i + 1}: first run ${first.text} (${first.total}), ` +
          `second run ${second.text} (${second.total}).`,
      );
    }
  }
  console.log(`[check] determinism verified: two independent rankings agree on all ${firstRanking.length} candidates`);
}

// ---------------------------------------------------------------------------
// Gate check on the winning line, exactly as the sealed scorer states it
// ---------------------------------------------------------------------------

// Re-check the final entry text against the gate as a standalone string,
// the way the sealed scorer will see it: UTF-8 text, 1 to 120
// characters, not only whitespace. Returns the problems found, if any.
function gateCheckEntry(text: string): string[] {
  const problems: string[] = [];
  const chars = [...text];
  if (chars.length < GATE_MIN_CHARS) {
    problems.push(`entry is ${chars.length} characters, below the minimum of ${GATE_MIN_CHARS}`);
  }
  if (chars.length > GATE_MAX_CHARS) {
    problems.push(`entry is ${chars.length} characters, over the maximum of ${GATE_MAX_CHARS}`);
  }
  if (text.trim().length === 0) {
    problems.push("entry is only whitespace");
  }
  if (LINE_BREAK_PATTERN.test(text)) {
    problems.push("entry is not a single line");
  }
  return problems;
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

// Resolve the output directory: $MAKEFUN_OUTPUT_DIR when set, otherwise
// the harness default /output. The entry file is always entry.txt.
function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv.trim().length > 0) {
    return fromEnv;
  }
  return "/output";
}

// Write the winning line, read it back, and verify the bytes match what
// was written. A mismatch is fatal: the program exits non-zero rather
// than submitting an entry it cannot prove is correct.
function writeAndVerifyEntry(text: string, dir: string): string {
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "entry.txt");
  writeFileSync(path, text, "utf8");
  const readBack = readFileSync(path, "utf8");
  if (readBack !== text) {
    throw new Error(
      `Verification failed: read back ${JSON.stringify(readBack)} but wrote ${JSON.stringify(text)}.`,
    );
  }
  const bytes = Buffer.byteLength(readBack, "utf8");
  console.log(`[write] ${path} (${bytes} bytes, ${[...readBack].length} chars): ${JSON.stringify(readBack)}`);
  return path;
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

// Print the full ranking table so the choice is auditable: every
// candidate, its four criterion scores, its weighted total, its length
// in characters, and its rank.
function printRanking(ranked: ScoredCandidate[]): void {
  console.log("");
  console.log("Ranking (weights: funny 0.35, voice 0.30, place 0.20, tight 0.15)");
  console.log("rank  city                 funny  voice  place  tight  total  chars");
  console.log("----  -------------------  -----  -----  -----  -----  -----  -----");
  for (const entry of ranked) {
    const city = entry.city.padEnd(19, " ");
    const funny = String(entry.funny).padStart(5, " ");
    const voice = String(entry.voice).padStart(5, " ");
    const place = String(entry.place).padStart(5, " ");
    const tight = String(entry.tight).padStart(5, " ");
    const total = entry.total.toFixed(2).padStart(5, " ");
    const chars = String([...entry.text].length).padStart(5, " ");
    console.log(`${String(entry.rank).padStart(4, " ")}  ${city}  ${funny}  ${voice}  ${place}  ${tight}  ${total}  ${chars}`);
  }
  console.log("");
  for (const entry of ranked) {
    console.log(`${String(entry.rank).padStart(2, " ")}. ${entry.text}`);
  }
  console.log("");
}

// Print the winner's justification: the line, its scores, and why it won.
function printWinner(winner: ScoredCandidate, runnerUp: ScoredCandidate | undefined): void {
  console.log(`Winner: ${winner.text}`);
  console.log(`  city ${winner.city}, ${[...winner.text].length} chars, total ${winner.total.toFixed(2)}`);
  console.log(`  funny ${winner.funny}, voice ${winner.voice}, place ${winner.place}, tight ${winner.tight}`);
  console.log(`  Why: ${winner.why}`);
  if (runnerUp !== undefined) {
    const margin = Math.round((winner.total - runnerUp.total) * 100) / 100;
    console.log(`  Runner-up: ${runnerUp.city} (${runnerUp.total.toFixed(2)}), margin ${margin.toFixed(2)}`);
  }
  console.log("");
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  console.log("Funniest Forecast for a City That Isn't — deterministic entry picker");
  console.log("Competition: u-eager-stork-81-9647-funniest-forecast-for-a-city-2a8769cf");
  console.log(`Candidates considered: ${CANDIDATES.length}`);

  // 1. Hard gates first: criterion 1 (a forecast for a city that does
  // not exist — the line must name its invented city and contain
  // weather) and the sealed gate (1–120 chars, not only whitespace,
  // one line). Nothing ineligible is ever scored.
  const eligible = eligibleCandidates(CANDIDATES);
  console.log(`Eligible after validation: ${eligible.length}`);

  // 2. Score and rank on the judge's four scored criteria.
  const ranked = rankCandidates(eligible);
  verifyDeterminism(eligible, ranked);
  printRanking(ranked);

  // 3. The winner is the top-ranked candidate.
  const winner = ranked[0];
  const runnerUp = ranked[1];
  printWinner(winner, runnerUp);

  // 4. Gate-check the winning line exactly as the sealed scorer will.
  const gateProblems = gateCheckEntry(winner.text);
  if (gateProblems.length > 0) {
    for (const problem of gateProblems) {
      console.error(`[gate] ${problem}`);
    }
    process.exit(1);
  }
  console.log(`[gate] passes: ${[...winner.text].length} chars, single line, not whitespace`);

  // 5. Write it, read it back, verify the bytes match.
  const dir = outputDir();
  writeAndVerifyEntry(winner.text, dir);

  console.log(`Done. Entry: ${winner.text}`);
}

main();
