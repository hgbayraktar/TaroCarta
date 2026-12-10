import { View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SmallCard } from './SmallCard';
import type { DrawnCard } from '../../domain/entities/Reading';
import type { Slot } from '@constants/spreads';

interface GeometricSpreadProps {
  cards: DrawnCard[];
  layout: readonly Slot[];
  revealedIndices: Set<number>;
  onCardPress: (index: number) => void;
}

const MAX_CARD = 72;
const GAP = 8;
const LABEL = 18;

/** Lays cards out on a grid of cells so every spread can have its own shape; cards show their number, the list below names the positions. */
export function GeometricSpread({ cards, layout, revealedIndices, onCardPress }: GeometricSpreadProps) {
  const { t } = useTranslation();
  const { width: screen } = useWindowDimensions();
  const cols = Math.max(...layout.map(([x]) => x)) + 1;
  const rows = Math.max(...layout.map(([, y]) => y)) + 1;
  const cardW = Math.min(MAX_CARD, (screen - 48 - GAP * (cols - 1)) / cols);
  const cellW = cardW + GAP;
  const cellH = (cardW * 112) / 72 + LABEL + GAP;

  return (
    <View style={{ width: cols * cellW - GAP, height: rows * cellH - GAP, alignSelf: 'center' }}>
      {cards.map((dc, i) => {
        const slot = layout[i];
        if (!slot) return null;
        const position = dc.position ? t(dc.position) : '';
        return (
          <View key={`${dc.card.id}-${i}`} style={{ position: 'absolute', left: slot[0] * cellW, top: slot[1] * cellH }}>
            <SmallCard
              width={cardW}
              cardId={dc.card.id}
              isRevealed={revealedIndices.has(i)}
              isReversed={dc.isReversed}
              cardName={revealedIndices.has(i) ? t(dc.card.nameKey) : undefined}
              positionLabel={`${i + 1}`}
              onPress={() => onCardPress(i)}
              accessibilityLabel={t('accessibility.spread_card', { position })}
            />
          </View>
        );
      })}
    </View>
  );
}

/** Tiny outline of a spread's shape for the explore list. */
export function LayoutPreview({ layout, size = 64 }: { layout: readonly Slot[]; size?: number }) {
  const cols = Math.max(...layout.map(([x]) => x)) + 1;
  const rows = Math.max(...layout.map(([, y]) => y)) + 1;
  const cell = size / Math.max(cols, rows * 1.4);
  const w = cell * 0.7;
  return (
    <View style={{ width: cols * cell, height: rows * cell * 1.4 }}>
      {layout.map(([x, y], i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: x * cell,
            top: y * cell * 1.4,
            width: w,
            height: w * 1.55,
            borderRadius: 2,
            borderWidth: 1,
            borderColor: '#C9A84C',
            backgroundColor: 'rgba(155,127,212,0.35)',
          }}
        />
      ))}
    </View>
  );
}
