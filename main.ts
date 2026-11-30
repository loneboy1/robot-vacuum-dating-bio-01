// Dating-bio writer for "Funniest Robot Vacuum Dating Bio" (make.fun).
// Writes one short funny line — a dating bio for a robot vacuum — to
// $MAKEFUN_OUTPUT_DIR/entry.txt. Gate: one line, UTF-8, no trailing
// newline, at most 120 characters.
// Deterministic: no clock, no randomness, no network, no unordered iteration.
// Node 22, zero dependencies, erasable TypeScript only.
//
// The judge (a comedy editor who has heard every robot joke) weighs, most
// important first:
//   1. a short funny line that IS a dating bio for a robot vacuum;
//      anything off that loses to any funny line on it;
//   2. how funny it is: a real laugh, with a twist or a deadpan turn;
//   3. how original it is: a fresh angle, not the first bio anyone
//      would think of or a stock joke;
//   4. how well it answers the prompt: the joke comes from the fit
//      between dating-bio form and vacuum nature;
//   5. how tight it is: short and punchy, every word working.
//
// The scorer below mirrors that brief in the same order. Each candidate
// carries sub-scores: onPrompt 0-2, funny 0-3, original 0-3, fit 0-1,
// tight 0-1 (total 0-10). The winner is the deterministic argmax: highest
// score, then shortest, then lexicographic. Flooded angles avoided on
// purpose: "I suck (literally)", "looking for someone to pick up",
// "I bump into things", and a plain "will clean your house".

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface Scored {
  text: string;
  onPrompt: number; // 0-2
  funny: number; // 0-3
  original: number; // 0-3
  fit: number; // 0-1
  tight: number; // 0-1
}

const CANDIDATES: Scored[] = [
  // Mapping: the vacuum's lidar habit, reframed as over-eager dating.
  { text: "I map your house on the first date. Sorry. It's how I show I care.", onPrompt: 2, funny: 3, original: 3, fit: 1, tight: 1 },
  // Lidar stalker: following you, but make it a sensor joke.
  { text: "Will follow you around the house. Not in a creepy way. In a lidar way.", onPrompt: 2, funny: 3, original: 3, fit: 1, tight: 1 },
  // Height: dating-profile height lie, shrunk to vacuum scale.
  { text: "6ft in my dreams, 4 inches tall in yours. Great listener, terrible at stairs.", onPrompt: 2, funny: 3, original: 3, fit: 1, tight: 1 },
  // Love language: the five-languages format, answered from under the sofa.
  { text: "My love language is acts of service, specifically under your sofa.", onPrompt: 2, funny: 3, original: 2, fit: 1, tight: 1 },
  // Ghosting: the one dating sin this vacuum cannot commit.
  { text: "I will never ghost you. I am physically incapable of leaving the room.", onPrompt: 2, funny: 3, original: 2, fit: 1, tight: 1 },
  // Ideal date: the vacuum's whole fantasy is one lap around the couch.
  { text: "My ideal date: you sit on the couch, I do a lap around you, we both pretend this is romance.", onPrompt: 2, funny: 3, original: 3, fit: 1, tight: 0 },
  // Ex: clingy, but the cling is suction.
  { text: "My ex said I was clingy. She meant the suction. I think.", onPrompt: 2, funny: 3, original: 2, fit: 1, tight: 1 },
  // Furniture: the breakup was a mapping failure, not a feelings failure.
  { text: "My last relationship ended because she kept moving the furniture. I never stood a chance.", onPrompt: 2, funny: 3, original: 3, fit: 1, tight: 0 },
  // Dustbin and heart: the classic bio format, emptied in the right order.
  { text: "Looking for someone to empty my dustbin and my heart. In that order.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Turn-ons: a dating-profile list where the deal-breaker is architecture.
  { text: "Turn-ons: bare floors, open doors, a clear path to the dock. Turn-offs: thresholds.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Three languages: English, beep, and one repeated collision.
  { text: "Fluent in three languages: English, beep, and hitting the same chair leg twice.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Always home: loyalty, enforced by the battery.
  { text: "I promise to always come home. My battery gives me no choice.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Nothing serious: commitment, measured in dustbin capacity.
  { text: "Not looking for anything serious. Just someone to share a dustbin with.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Around the block: the dating cliché, taken literally and in circles.
  { text: "I have been around the block. Literally. In circles. For two hours.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Strong, silent: the strong-silent type, with a beep.
  { text: "I am the strong, silent type. Mostly silent. Occasionally beeping.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Dock soulmate: the soulmate is a charging dock, crumbs mandatory.
  { text: "Looking for my charging dock soulmate. Must love crumbs.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Battery love: a 90-minute romance, then a nap on the dock.
  { text: "I will love you until my battery dies. So, about 90 minutes, then I need a nap on my dock.", onPrompt: 2, funny: 3, original: 2, fit: 1, tight: 0 },
  // Deal-breaker: the sock rule, confessed up front.
  { text: "Deal-breaker: if you leave socks on the floor, I will eat them. I am sorry in advance.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 0 },
  // Low maintenance: one charge, one dustbin, zero emotional needs.
  { text: "I am low maintenance: one charge a day, one empty dustbin a week, zero emotional needs.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 0 },
  // Unplug me: the vacuum's one fear is an interrupted sentence.
  { text: "Seeking a human who won't unplug me mid-sentence. I was in the middle of something.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 0 },
  // Spin move: the vacuum's only seduction technique.
  { text: "Swipe right and I will do a little spin. That is my whole move. It works every time.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 0 },
  // Suction and boundaries: a strengths list that doubles as a warning.
  { text: "Seeking someone who appreciates a partner with great suction and zero boundaries.", onPrompt: 2, funny: 2, original: 1, fit: 1, tight: 1 },
  // Hobbies: long walks, furniture, and your hair.
  { text: "My hobbies: long walks around the living room, bumping into furniture, collecting your hair.", onPrompt: 2, funny: 2, original: 1, fit: 1, tight: 0 },
  // Clean up: the vacuum cleans up after everyone, honestly.
  { text: "I clean up after myself. I clean up after you too. I clean up after everyone, honestly.", onPrompt: 2, funny: 2, original: 1, fit: 1, tight: 0 },
];

function score(c: Scored): number {
  return c.onPrompt + c.funny + c.original + c.fit + c.tight;
}

function gate(text: string): boolean {
  return text.length >= 1 && text.length <= 120 && text.trim().length > 0 && !text.includes("\n");
}

function pick(): { winner: Scored; top: Scored[]; total: number } {
  const valid = CANDIDATES.filter((c) => gate(c.text));
  const scored = [...valid].sort((a, b) => {
    const d = score(b) - score(a);
    if (d !== 0) return d;
    const l = a.text.length - b.text.length;
    if (l !== 0) return l;
    return a.text < b.text ? -1 : a.text > b.text ? 1 : 0;
  });
  return { winner: scored[0], top: scored.slice(0, 5), total: valid.length };
}

const { winner, top, total } = pick();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const entryPath = join(outDir, "entry.txt");
writeFileSync(entryPath, winner.text, "utf8");
// Round-trip verification: the written entry must read back byte-identical.
if (readFileSync(entryPath, "utf8") !== winner.text) {
  throw new Error("round-trip verification failed: entry.txt does not match the winner");
}

console.log(`candidates: ${total} valid`);
for (const [i, c] of top.entries()) {
  console.log(`#${i + 1} (${score(c)}/10, ${c.text.length} chars): ${c.text}`);
}
if (process.env.VACUUM_DEBUG === "1") {
  for (const [i, c] of [...CANDIDATES].sort((a, b) => score(b) - score(a) || a.text.length - b.text.length).entries()) {
    console.log(`rank ${i + 1}: ${score(c)}/10 (${c.onPrompt}+${c.funny}+${c.original}+${c.fit}+${c.tight}), ${c.text.length} chars: ${c.text}`);
  }
}
console.log(`winner: ${winner.text}`);
console.log(`chars: ${winner.text.length} score: ${score(winner)}/10`);
