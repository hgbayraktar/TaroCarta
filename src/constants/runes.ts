/** Elder Futhark, in traditional order. Names are the same in every language. */
export const RUNES = [
  ['fehu', 'ᚠ'], ['uruz', 'ᚢ'], ['thurisaz', 'ᚦ'], ['ansuz', 'ᚨ'], ['raidho', 'ᚱ'], ['kenaz', 'ᚲ'],
  ['gebo', 'ᚷ'], ['wunjo', 'ᚹ'], ['hagalaz', 'ᚺ'], ['nauthiz', 'ᚾ'], ['isa', 'ᛁ'], ['jera', 'ᛃ'],
  ['eihwaz', 'ᛇ'], ['perthro', 'ᛈ'], ['algiz', 'ᛉ'], ['sowilo', 'ᛊ'], ['tiwaz', 'ᛏ'], ['berkano', 'ᛒ'],
  ['ehwaz', 'ᛖ'], ['mannaz', 'ᛗ'], ['laguz', 'ᛚ'], ['ingwaz', 'ᛜ'], ['dagaz', 'ᛞ'], ['othala', 'ᛟ'],
] as const;

export type Rune = (typeof RUNES)[number];

/** Draws `count` different runes. */
export function drawRunes(count: number, random: () => number = Math.random): Rune[] {
  const pool = [...RUNES];
  const out: Rune[] = [];
  while (out.length < count && pool.length) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]!);
  return out;
}

export type PendulumAnswer = 'yes' | 'no' | 'maybe' | 'later';

/** Yes and no are equally likely; an open answer is rarer. */
export function pendulumAnswer(random: () => number = Math.random): PendulumAnswer {
  const r = random();
  return r < 0.38 ? 'yes' : r < 0.76 ? 'no' : r < 0.92 ? 'maybe' : 'later';
}
