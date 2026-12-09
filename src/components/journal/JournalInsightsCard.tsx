import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTranslation } from 'react-i18next';
import { MysticText } from '../ui/MysticText';
import type { JournalInsights } from '../../utils/journalInsights';

interface JournalInsightsCardProps {
  insights: JournalInsights;
  isPremium: boolean;
  onUnlock: () => void;
}

/** Premium "your tarot patterns" summary; blurred with an unlock prompt for free users. */
export function JournalInsightsCard({ insights, isPremium, onUnlock }: JournalInsightsCardProps) {
  const { t } = useTranslation();

  return (
    <View className="rounded-2xl border border-gold/40 bg-surface overflow-hidden mb-6">
      <View className="p-5 gap-3">
        <MysticText variant="gold" size="sm" className="uppercase tracking-widest">
          ✧ {t('insights.title')}
        </MysticText>
        <View className="flex-row justify-between">
          <Stat label={t('insights.readings')} value={String(insights.readings)} />
          <Stat label={t('insights.cards')} value={String(insights.cardsDrawn)} />
          <Stat label={t('insights.reversed')} value={`%${insights.reversedPct}`} />
        </View>
        {insights.dominantSuit && (
          <MysticText variant="body" size="sm" style={{ lineHeight: 20 }}>
            {t(`insights.suit_${insights.dominantSuit}`)}
          </MysticText>
        )}
        {insights.topCards.length > 0 && (
          <View className="gap-1">
            <MysticText variant="muted" size="xs" className="uppercase tracking-widest">
              {t('insights.top_cards')}
            </MysticText>
            {insights.topCards.map((c) => (
              <MysticText key={c.id} variant="gold" size="sm">
                {t(c.nameKey)} ×{c.count}
              </MysticText>
            ))}
          </View>
        )}
      </View>
      {!isPremium && (
        <>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <TouchableOpacity
            onPress={onUnlock}
            accessibilityRole="button"
            style={StyleSheet.absoluteFill}
            className="items-center justify-center gap-1 px-6"
          >
            <MysticText variant="gold" size="lg">✧</MysticText>
            <MysticText variant="heading" size="sm" className="text-center">
              {t('insights.locked_title')}
            </MysticText>
            <MysticText variant="muted" size="xs" style={{ textAlign: 'center' }}>
              {t('insights.locked_cta')}
            </MysticText>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="items-center flex-1">
      <MysticText variant="heading" size="lg">{value}</MysticText>
      <MysticText variant="muted" size="xs">{label}</MysticText>
    </View>
  );
}
