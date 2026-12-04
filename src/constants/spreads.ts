import type { SpreadType } from '../domain/entities/Reading';

export interface SpreadConfig {
  key: Exclude<SpreadType, 'daily'>;
  labelKey: string;
  cardCount: number;
  premium: boolean;
  positionKeys: readonly string[];
}

export const SPREADS: readonly SpreadConfig[] = [
  {
    key: 'single',
    labelKey: 'spread.type_single',
    cardCount: 1,
    premium: false,
    positionKeys: ['spread.position_message'],
  },
  {
    key: 'three_card',
    labelKey: 'spread.type_three',
    cardCount: 3,
    premium: false,
    positionKeys: ['spread.past', 'spread.present', 'spread.future'],
  },
  {
    key: 'celtic_cross',
    labelKey: 'spread.type_celtic',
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
];

export const SPREAD_LABEL_KEYS: Record<SpreadType, string> = {
  daily: 'home.title',
  single: 'spread.type_single',
  three_card: 'spread.type_three',
  celtic_cross: 'spread.type_celtic',
  relationship: 'spread.type_relationship',
};

export function getSpread(key: string | undefined): SpreadConfig | undefined {
  return SPREADS.find((s) => s.key === key);
}
