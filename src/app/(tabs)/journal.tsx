import { View, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useCallback, useMemo, useState } from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router, useFocusEffect } from 'expo-router';

import { AnimatedBackground } from '@components/ui/AnimatedBackground';
import { MysticText } from '@components/ui/MysticText';
import { AdBanner } from '@components/ui/AdBanner';
import { ScreenErrorBoundary } from '@components/ui/ScreenErrorBoundary';
import { JournalInsightsCard } from '@components/journal/JournalInsightsCard';
import { PaywallModal } from '@components/paywall/PaywallModal';
import { computeInsights } from '@utils/journalInsights';
import { useSubscriptionStore } from '@store/useSubscriptionStore';

import { journalRepository } from '@data/repositories/JournalRepository';
import { cardRepository } from '@data/repositories/CardRepository';
import { SPREAD_LABEL_KEYS } from '@constants/spreads';
import { colors } from '@constants/colors';
import type { JournalEntry } from '@domain/entities/JournalEntry';

export { ScreenErrorBoundary as ErrorBoundary };

function formatDate(date: Date, locale: string): string {
  return date.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function JournalScreen() {
  const { t, i18n } = useTranslation();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [paywallVisible, setPaywallVisible] = useState(false);
  const isPremium = useSubscriptionStore((s) => s.isPremium);
  const insights = useMemo(() => computeInsights(entries), [entries]);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      setEntries(await journalRepository.getEntries(200));
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadEntries();
    }, [loadEntries])
  );

  return (
    <View className="flex-1 bg-background">
      <AnimatedBackground />
      <SafeAreaView className="flex-1" edges={['top']}>
        <ScrollView contentContainerClassName="flex-grow px-6 py-8" showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeInDown.duration(600)} className="items-center w-full mb-8">
            <MysticText variant="gold" size="sm" className="mb-1 tracking-widest uppercase">
              {t('tabs.journal')}
            </MysticText>
            <MysticText variant="heading" size="xl" className="text-center">
              {t('journal.title')}
            </MysticText>
          </Animated.View>

          {loading && entries.length === 0 && (
            <ActivityIndicator color={colors.gold} size="large" className="mt-16" />
          )}

          {loadError && (
            <TouchableOpacity onPress={() => void loadEntries()} className="items-center mt-16 gap-2">
              <MysticText variant="muted" size="sm" style={{ textAlign: 'center' }}>
                {t('errors.generic')}
              </MysticText>
              <MysticText variant="gold" size="sm">{t('errors.retry')}</MysticText>
            </TouchableOpacity>
          )}

          {!loading && !loadError && entries.length === 0 && (
            <Animated.View
              entering={FadeInDown.duration(700).delay(150)}
              className="flex-1 items-center justify-center gap-4 mt-16"
            >
              <MysticText variant="gold" size="xxl">☾</MysticText>
              <MysticText variant="gold" size="lg" className="text-center">
                {t('journal.empty_title')}
              </MysticText>
              <MysticText variant="muted" size="sm" style={{ textAlign: 'center' }}>
                {t('journal.empty_subtitle')}
              </MysticText>
            </Animated.View>
          )}

          {entries.length >= 2 && (
            <JournalInsightsCard
              insights={insights}
              isPremium={isPremium}
              onUnlock={() => setPaywallVisible(true)}
            />
          )}

          {entries.map((entry, index) => {
            const firstCardId = entry.cards?.[0]?.id ?? entry.cardIds[0];
            const firstCard = firstCardId ? cardRepository.getCardById(firstCardId) : undefined;
            const extraCount = entry.cardIds.length - 1;
            const spreadLabel = entry.spreadType
              ? t(SPREAD_LABEL_KEYS[entry.spreadType])
              : t('journal.reading');

            return (
              <Animated.View key={entry.id} entering={FadeInDown.duration(500).delay(Math.min(index, 10) * 50)}>
                <TouchableOpacity
                  onPress={() => router.push({ pathname: '/journal/[id]', params: { id: entry.id } })}
                  accessibilityRole="button"
                  className="bg-surface border border-border rounded-2xl p-4 mb-4"
                >
                  <View className="flex-row items-center justify-between mb-2">
                    <MysticText variant="muted" size="xs">
                      {formatDate(entry.createdAt, i18n.language)}
                    </MysticText>
                    <View className="flex-row items-center gap-2">
                      {entry.mood ? <MysticText size="sm">{entry.mood}</MysticText> : null}
                      <MysticText variant="muted" size="sm">›</MysticText>
                    </View>
                  </View>

                  <MysticText variant="muted" size="xs" className="uppercase tracking-widest mb-1">
                    {spreadLabel}
                  </MysticText>
                  <MysticText variant="gold" size="md">
                    {firstCard ? t(firstCard.nameKey) : '✦'}
                    {extraCount > 0 ? `  +${extraCount}` : ''}
                  </MysticText>

                  {(entry.note || entry.interpretation) && (
                    <MysticText variant="body" size="sm" numberOfLines={2} className="mt-2" style={{ lineHeight: 20 }}>
                      {entry.note || entry.interpretation}
                    </MysticText>
                  )}
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
      <AdBanner />
      <PaywallModal visible={paywallVisible} onClose={() => setPaywallVisible(false)} />
    </View>
  );
}
