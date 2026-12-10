import { useState } from 'react';
import { View, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { AnimatedBackground } from '@components/ui/AnimatedBackground';
import { MysticText } from '@components/ui/MysticText';
import { GoldButton } from '@components/ui/GoldButton';
import { ScreenErrorBoundary } from '@components/ui/ScreenErrorBoundary';
import { ScreenHeader } from '@components/ui/ScreenHeader';
import { colors } from '@constants/colors';
import { drawRunes, type Rune } from '@constants/runes';

export { ScreenErrorBoundary as ErrorBoundary };

const THREE_LABELS = ['spread.past', 'spread.present', 'spread.future'] as const;

function RuneStone({ rune, size, delay }: { rune: Rune; size: number; delay: number }) {
  return (
    <Animated.View
      entering={ZoomIn.springify().damping(12).delay(delay)}
      style={{
        width: size,
        height: size * 1.25,
        borderRadius: size * 0.35,
        backgroundColor: '#3A3350',
        borderWidth: 1.5,
        borderColor: colors.gold,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.goldLight,
        shadowOpacity: 0.5,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 0 },
      }}
    >
      <MysticText style={{ fontSize: size * 0.55, color: colors.goldLight, lineHeight: size * 0.7 }}>{rune[1]}</MysticText>
    </Animated.View>
  );
}

export default function RuneScreen() {
  const { t } = useTranslation();
  const [runes, setRunes] = useState<Rune[]>([]);
  const [round, setRound] = useState(0);

  function draw(count: number) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setRunes(drawRunes(count));
    setRound((r) => r + 1);
  }

  return (
    <View className="flex-1 bg-background">
      <AnimatedBackground />
      <SafeAreaView className="flex-1">
        <ScreenHeader title={`ᚱ ${t('rune.title')} ᚱ`} />
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeInDown.duration(600)} className="items-center mb-6">
            <MysticText variant="heading" size="xxl" className="text-center">{t('rune.title')}</MysticText>
            <MysticText variant="muted" size="sm" className="text-center mt-1">{t('rune.subtitle')}</MysticText>
          </Animated.View>

          {runes.length > 0 && (
            <View key={round}>
              <View className="flex-row justify-center gap-4 mb-6">
                {runes.map((rune, i) => (
                  <View key={rune[0]} className="items-center gap-2">
                    {runes.length > 1 && (
                      <MysticText variant="muted" size="xs" className="uppercase tracking-widest">{t(THREE_LABELS[i] ?? 'spread.present')}</MysticText>
                    )}
                    <RuneStone rune={rune} size={runes.length > 1 ? 84 : 130} delay={i * 250} />
                  </View>
                ))}
              </View>
              {runes.map((rune, i) => (
                <Animated.View
                  key={rune[0]}
                  entering={FadeInDown.duration(500).delay(400 + i * 250)}
                  className="bg-surface/80 border border-border rounded-3xl p-5 mb-3"
                >
                  {runes.length > 1 && (
                    <MysticText variant="muted" size="xs" className="uppercase tracking-widest mb-1">{t(THREE_LABELS[i] ?? 'spread.present')}</MysticText>
                  )}
                  <MysticText variant="gold" size="lg">
                    {rune[1]}  {rune[0].charAt(0).toUpperCase() + rune[0].slice(1)} · {t(`rune.runes.${rune[0]}.keyword`)}
                  </MysticText>
                  <MysticText size="sm" className="mt-2" style={{ lineHeight: 21 }}>{t(`rune.runes.${rune[0]}.meaning`)}</MysticText>
                </Animated.View>
              ))}
            </View>
          )}

          {runes.length === 0 && (
            <MysticText variant="muted" size="sm" className="text-center mb-6">{t('rune.hint')}</MysticText>
          )}

          <View className="gap-3 mt-2">
            <GoldButton label={runes.length ? t('rune.again') : t('rune.draw_one')} onPress={() => draw(1)} />
            <TouchableOpacity onPress={() => draw(3)} accessibilityRole="button" className="items-center py-3 rounded-full border border-gold">
              <MysticText variant="gold" size="sm">{t('rune.draw_three')}</MysticText>
            </TouchableOpacity>
          </View>
          <MysticText variant="muted" size="xs" className="text-center mt-6">{t('pendulum.disclaimer')}</MysticText>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
