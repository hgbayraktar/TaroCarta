import type { SpreadType } from '../domain/entities/Reading';

export type SpreadCategory = 'love' | 'career' | 'future' | 'moon' | 'self' | 'time' | 'classic';

/** Card slot in grid cells: [column, row]; fractions are allowed as long as cards stay one cell apart. */
export type Slot = readonly [number, number];

export interface SpreadConfig {
  key: Exclude<SpreadType, 'daily'>;
  labelKey: string;
  descKey: string;
  category: SpreadCategory;
  cardCount: number;
  premium: boolean;
  positionKeys: readonly string[];
  /** Geometric layout; absent for spreads that have their own component. */
  layout?: readonly Slot[];
}

export const SPREAD_CATEGORIES: readonly { key: SpreadCategory; icon: string; colors: [string, string] }[] = [
  { key: 'love', icon: '💞', colors: ['#7B2D5B', '#3A1530'] },
  { key: 'career', icon: '💰', colors: ['#7A5A12', '#2E2208'] },
  { key: 'future', icon: '🔮', colors: ['#4B2C8C', '#1D1238'] },
  { key: 'moon', icon: '🌙', colors: ['#25407A', '#0F1A33'] },
  { key: 'self', icon: '🧘', colors: ['#1F6B5C', '#0B2A24'] },
  { key: 'time', icon: '📅', colors: ['#8A3B1F', '#33160B'] },
  { key: 'classic', icon: '🃏', colors: ['#5B4A8A', '#221B38'] },
];

const RING_4X4: readonly Slot[] = [
  [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [3, 3], [3, 2], [3, 1], [3, 0], [2, 0], [1, 0], [0, 0],
];

const positions = (key: string, count: number) =>
  Array.from({ length: count }, (_, i) => `catalog.positions.${key}.${i}`);

function spread(
  key: SpreadConfig['key'],
  category: SpreadCategory,
  premium: boolean,
  layout: readonly Slot[]
): SpreadConfig {
  return {
    key,
    labelKey: `catalog.spreads.${key}.name`,
    descKey: `catalog.spreads.${key}.desc`,
    category,
    cardCount: layout.length,
    premium,
    positionKeys: positions(key, layout.length),
    layout,
  };
}

export const SPREADS: readonly SpreadConfig[] = [
  {
    key: 'single',
    labelKey: 'spread.type_single',
    descKey: 'catalog.spreads.single.desc',
    category: 'classic',
    cardCount: 1,
    premium: false,
    positionKeys: ['spread.position_message'],
  },
  {
    key: 'three_card',
    labelKey: 'spread.type_three',
    descKey: 'catalog.spreads.three_card.desc',
    category: 'classic',
    cardCount: 3,
    premium: false,
    positionKeys: ['spread.past', 'spread.present', 'spread.future'],
  },
  {
    key: 'celtic_cross',
    labelKey: 'spread.type_celtic',
    descKey: 'catalog.spreads.celtic_cross.desc',
    category: 'classic',
    cardCount: 10,
    premium: true,
    positionKeys: [
      'celtic.present',
      'celtic.challenge',
      'celtic.foundation',
      'celtic.past',
      'celtic.potential',
      'celtic.near_future',
      'celtic.self',
      'celtic.environment',
      'celtic.hopes',
      'celtic.outcome',
    ],
  },
  {
    key: 'relationship',
    labelKey: 'spread.type_relationship',
    descKey: 'catalog.spreads.relationship.desc',
    category: 'love',
    cardCount: 5,
    premium: true,
    positionKeys: [
      'relationship.you',
      'relationship.partner',
      'relationship.connection',
      'relationship.challenge',
      'relationship.potential',
    ],
  },
  spread('love', 'love', false, [[0, 0], [2, 0], [1, 0.5], [0.5, 1.5], [1.5, 1.5]]),
  spread('soulmate', 'love', true, [[1, 0], [0, 0.5], [2, 0.5], [0, 1.5], [2, 1.5], [1, 2]]),
  spread('ex_lover', 'love', true, [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1]]),
  spread('marriage', 'love', true, [[0, 0], [2, 0], [1, 0.5], [0, 1.5], [2, 1.5], [1, 1.5], [1, 2.5]]),
  spread('career', 'career', false, [[1, 1], [0, 1], [2, 1], [1, 0], [1, 2]]),
  spread('money', 'career', true, [[1, 0], [0.5, 1], [1.5, 1], [0, 2], [2, 2]]),
  spread('decision', 'future', false, [[1, 2], [0, 1], [2, 1], [1, 1], [1, 0]]),
  spread('horseshoe', 'future', true, [[0, 0], [0, 1], [1, 1.8], [2, 2.2], [3, 1.8], [4, 1], [4, 0]]),
  spread('pentagram', 'future', true, [[1, 0], [0, 0.8], [2, 0.8], [0.4, 2], [1.6, 2]]),
  spread('new_moon', 'moon', false, [[0, 0.5], [1, 0], [2, 0.5]]),
  spread('full_moon', 'moon', false, [[0, 0], [1, 0.5], [2, 0]]),
  spread('zodiac', 'moon', true, RING_4X4),
  spread('mind_body_spirit', 'self', false, [[1, 0], [0, 1], [2, 1]]),
  spread('self_discovery', 'self', true, [[1, 0], [0, 0.7], [2, 0.7], [0, 1.7], [2, 1.7], [1, 2.4]]),
  spread('shadow_work', 'self', true, [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]),
  spread('life_path', 'self', true, [[0, 2], [1, 2], [2, 2], [2, 1], [1, 1], [0, 1], [1, 0]]),
  spread('dream', 'self', true, [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]),
  spread('weekly', 'time', false, [[0, 0], [1, 0], [2, 0], [3, 0], [0.5, 1], [1.5, 1], [2.5, 1]]),
  spread('monthly', 'time', false, [[0, 0], [1, 0], [2, 0], [3, 0]]),
  spread('year_ahead', 'time', true, Array.from({ length: 12 }, (_, i) => [i % 4, Math.floor(i / 4)] as const)),
];

export const SPREAD_LABEL_KEYS: Record<SpreadType, string> = {
  daily: 'home.title',
  ...(Object.fromEntries(SPREADS.map((s) => [s.key, s.labelKey])) as Record<SpreadConfig['key'], string>),
};

export function getSpread(key: string | undefined): SpreadConfig | undefined {
  return SPREADS.find((s) => s.key === key);
}
