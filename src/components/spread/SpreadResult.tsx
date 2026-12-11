import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { MysticText } from '../ui/MysticText';
import { ReportAIButton } from '../ui/ReportAIButton';
import type { DrawnCard } from '../../domain/entities/Reading';

interface SpreadResultProps {
  cards: DrawnCard[];
  interpretation: string;
}

/** Displays the AI interpretation and drawn card summary for a spread. */
export function SpreadResult({ cards, interpretation }: SpreadResultProps) {
  const { t } = useTranslation();

  return (
    <View className="gap-4 p-5">
      <View className="gap-2">
        {cards.map((dc, i) => (
          <View key={`${dc.card.id}-${i}`} className="flex-row items-start gap-2">
            <MysticText variant="gold" size="sm">✦</MysticText>
            <MysticText variant="body" size="sm" className="flex-1">
              {dc.position ? `${t(dc.position)}: ` : ''}
              {t(dc.card.nameKey)}
              {dc.isReversed ? ` (${t('card.reversed')})` : ''}
            </MysticText>
          </View>
        ))}
      </View>

      <View className="h-px bg-border" />

      <MysticText variant="body" size="sm" style={{ lineHeight: 24 }}>
        {interpretation}
      </MysticText>
      <ReportAIButton text={interpretation} />
    </View>
  );
}
