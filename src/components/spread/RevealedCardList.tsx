import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { MysticText } from '../ui/MysticText';
import type { DrawnCard } from '../../domain/entities/Reading';

interface RevealedCardListProps {
  cards: DrawnCard[];
  revealedIndices: Set<number>;
}

/** Shows position, name and core meaning for each revealed card before the AI reading. */
export function RevealedCardList({ cards, revealedIndices }: RevealedCardListProps) {
  const { t } = useTranslation();

  return (
    <View className="w-full gap-3">
      {cards.map((dc, index) => {
        if (!revealedIndices.has(index)) return null;
        const meaningKey = dc.isReversed ? dc.card.reversedMeaningKey : dc.card.uprightMeaningKey;
        return (
          <Animated.View
            key={`${dc.card.id}-${index}`}
            entering={FadeInDown.duration(400)}
            className="bg-surface border border-border rounded-2xl p-4 gap-1"
          >
            {dc.position ? (
              <MysticText variant="muted" size="xs" className="uppercase tracking-widest">
                {t(dc.position)}
              </MysticText>
            ) : null}
            <MysticText variant="gold" size="md">
              {t(dc.card.nameKey)}
              {dc.isReversed ? ` · ${t('card.reversed')}` : ''}
            </MysticText>
            <MysticText variant="body" size="sm" style={{ lineHeight: 20 }}>
              {t(meaningKey)}
            </MysticText>
          </Animated.View>
        );
      })}
    </View>
  );
}
