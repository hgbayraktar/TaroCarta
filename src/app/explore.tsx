import { useState } from 'react';
import { View, ScrollView, TouchableOpacity, I18nManager } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { router, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AnimatedBackground } from '@components/ui/AnimatedBackground';
import { MysticText } from '@components/ui/MysticText';
import { ScreenErrorBoundary } from '@components/ui/ScreenErrorBoundary';
import { LayoutPreview } from '@components/spread/GeometricSpread';
import { colors } from '@constants/colors';
import { SPREADS, SPREAD_CATEGORIES, type SpreadCategory, type SpreadConfig } from '@constants/spreads';
import { useSubscriptionStore } from '@store/useSubscriptionStore';

export { ScreenErrorBoundary as ErrorBoundary };

type CategoryKey = SpreadCategory | 'oracle';

const ORACLE = { key: 'oracle' as const, icon: 'ᚱ', colors: ['#2E5E4E', '#0E2019'] as [string, string] };
const ORACLE_TOOLS: { key: string; icon: string; href: Href; titleKey: string; descKey: string }[] = [
  { key: 'rune', icon: 'ᚠ', href: '/rune', titleKey: 'rune.title', descKey: 'rune.subtitle' },
  { key: 'pendulum', icon: '◈', href: '/pendulum', titleKey: 'pendulum.title', descKey: 'pendulum.subtitle' },
];

function previewFor(spread: SpreadConfig) {
  if (spread.layout) return spread.layout;
  if (spread.key === 'single') return [[0, 0]] as const;
  if (spread.key === 'three_card') return [[0, 0], [1, 0], [2, 0]] as const;
  if (spread.key === 'relationship') return [[0, 0], [2, 0], [1, 0.6], [0.5, 1.6], [1.5, 1.6]] as const;
  return [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [3, 0], [3, 1], [3, 2], [3, 3]] as const;
}

export default function ExploreScreen() {
  const { t } = useTranslation();
  const isPremium = useSubscriptionStore((s) => s.isPremium);
  const [category, setCategory] = useState<CategoryKey | null>(null);

  const categories = [...SPREAD_CATEGORIES, ORACLE];
  const active = categories.find((c) => c.key === category);
  const spreads = SPREADS.filter((s) => s.category === category);

  function openSpread(key: SpreadConfig['key']) {
    void Haptics.selectionAsync();
    router.dismissTo({ pathname: '/spreads', params: { type: key } });
  }

  function handleBack() {
    if (category) setCategory(null);
    else router.back();
  }

  return (
    <View className="flex-1 bg-background">
      <AnimatedBackground />
      <SafeAreaView className="flex-1">
        <View className="flex-row items-center px-4 pt-2">
          <TouchableOpacity
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            className="w-10 h-10 rounded-full bg-surface/70 border border-border items-center justify-center"
          >
            <MysticText variant="gold" size="lg">{I18nManager.isRTL ? '›' : '‹'}</MysticText>
          </TouchableOpacity>
          <MysticText variant="gold" size="xs" className="flex-1 text-center tracking-widest uppercase">
            {t('catalog.explore_kicker')}
          </MysticText>
          <View className="w-10" />
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
          {!active ? (
            <>
              <Animated.View entering={FadeInDown.duration(600)} className="items-center mb-6">
                <MysticText variant="heading" size="xxl" className="text-center">{t('catalog.explore_title')}</MysticText>
                <MysticText variant="muted" size="sm" className="text-center mt-1">{t('catalog.explore_subtitle')}</MysticText>
              </Animated.View>
              <View className="flex-row flex-wrap justify-between" style={{ rowGap: 12 }}>
                {categories.map((c, i) => {
                  const count = c.key === 'oracle' ? ORACLE_TOOLS.length : SPREADS.filter((s) => s.category === c.key).length;
                  return (
                    <Animated.View key={c.key} entering={FadeInDown.duration(500).delay(80 * i)} style={{ width: '48%' }}>
                      <TouchableOpacity
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setCategory(c.key);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={t(`catalog.categories.${c.key}.name`)}
                      >
                        <LinearGradient
                          colors={c.colors}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={{ borderRadius: 22, padding: 16, minHeight: 150, borderWidth: 1, borderColor: colors.gold + '55' }}
                        >
                          <MysticText style={{ fontSize: 34, color: colors.goldLight }}>{c.icon}</MysticText>
                          <MysticText variant="gold" size="md" className="mt-3">{t(`catalog.categories.${c.key}.name`)}</MysticText>
                          <MysticText size="xs" className="mt-1" style={{ color: colors.purpleLight }}>
                            {t(`catalog.categories.${c.key}.desc`)}
                          </MysticText>
                          <MysticText variant="muted" size="xs" className="mt-2">{t('catalog.spread_count', { count })}</MysticText>
                        </LinearGradient>
                      </TouchableOpacity>
                    </Animated.View>
                  );
                })}
              </View>
            </>
          ) : (
            <>
              <Animated.View entering={FadeInDown.duration(500)} className="items-center mb-6">
                <MysticText style={{ fontSize: 40, color: colors.goldLight }}>{active.icon}</MysticText>
                <MysticText variant="heading" size="xl" className="text-center mt-2">
                  {t(`catalog.categories.${active.key}.name`)}
                </MysticText>
                <MysticText variant="muted" size="sm" className="text-center mt-1">
                  {t(`catalog.categories.${active.key}.desc`)}
                </MysticText>
              </Animated.View>

              {active.key === 'oracle'
                ? ORACLE_TOOLS.map((tool, i) => (
                    <Animated.View key={tool.key} entering={FadeInDown.duration(500).delay(70 * i)}>
                      <TouchableOpacity
                        onPress={() => router.push(tool.href)}
                        accessibilityRole="button"
                        className="flex-row items-center gap-4 bg-surface/80 border border-border rounded-3xl p-4 mb-3"
                      >
                        <View className="w-16 h-16 rounded-2xl bg-surfaceAlt items-center justify-center">
                          <MysticText style={{ fontSize: 32, color: colors.goldLight }}>{tool.icon}</MysticText>
                        </View>
                        <View className="flex-1">
                          <MysticText variant="gold" size="md">{t(tool.titleKey)}</MysticText>
                          <MysticText variant="muted" size="xs" className="mt-1">{t(tool.descKey)}</MysticText>
                          <MysticText size="xs" className="mt-1" style={{ color: colors.purpleLight }}>{t('catalog.free')}</MysticText>
                        </View>
                      </TouchableOpacity>
                    </Animated.View>
                  ))
                : spreads.map((s, i) => {
                    const locked = s.premium && !isPremium;
                    return (
                      <Animated.View key={s.key} entering={FadeInDown.duration(500).delay(70 * i)}>
                        <TouchableOpacity
                          onPress={() => openSpread(s.key)}
                          accessibilityRole="button"
                          accessibilityLabel={t(s.labelKey)}
                          className="flex-row items-center gap-4 bg-surface/80 border border-border rounded-3xl p-4 mb-3"
                        >
                          <View className="w-20 h-20 rounded-2xl bg-surfaceAlt items-center justify-center">
                            <LayoutPreview layout={previewFor(s)} size={56} />
                          </View>
                          <View className="flex-1">
                            <MysticText variant="gold" size="md">{t(s.labelKey)}</MysticText>
                            <MysticText variant="muted" size="xs" className="mt-1">{t(s.descKey)}</MysticText>
                            <MysticText size="xs" className="mt-1" style={{ color: locked ? colors.gold : colors.purpleLight }}>
                              {t('spread.card_count', { count: s.cardCount })} · {s.premium ? `✧ ${t('spread.premium_badge')}` : t('catalog.free')}
                            </MysticText>
                          </View>
                        </TouchableOpacity>
                      </Animated.View>
                    );
                  })}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
