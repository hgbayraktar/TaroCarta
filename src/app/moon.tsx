import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { View, ScrollView, TouchableOpacity, I18nManager } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, {
  FadeIn,
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';

import { AnimatedBackground } from '@components/ui/AnimatedBackground';
import { MysticText } from '@components/ui/MysticText';
import { MoonDisc } from '@components/ui/MoonDisc';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { ScreenErrorBoundary } from '@components/ui/ScreenErrorBoundary';
import { colors } from '@constants/colors';
import { getMoonPhase, nextMoonEvent, MOON_PHASES, MOON_EMOJI, type MoonPhaseKey } from '../utils/moonPhase';
import { moonSignIndex, zodiacSign } from '../utils/astrology';

export { ScreenErrorBoundary as ErrorBoundary };

const MOON_SIZE = 190;

function Card({ delay, children }: { delay: number; children: ReactNode }) {
  return (
    <Animated.View
      entering={FadeInDown.duration(700).delay(delay)}
      className="bg-surface/80 border border-border rounded-3xl p-5 mb-5"
    >
      {children}
    </Animated.View>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <View className="px-3 py-1.5 rounded-full bg-surfaceAlt/80 border border-border">
      <MysticText size="xs" style={{ color: colors.purpleLight }}>{children}</MysticText>
    </View>
  );
}

/** Soft halo that breathes behind the moon. */
function Halo() {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [pulse]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.25 + pulse.value * 0.25,
    transform: [{ scale: 1 + pulse.value * 0.08 }],
  }));
  const d = MOON_SIZE + 70;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: d, height: d }, style]}>
      <Svg width={d} height={d}>
        <Defs>
          <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
            <Stop offset="0.55" stopColor={colors.goldLight} stopOpacity={0.55} />
            <Stop offset="0.75" stopColor={colors.purple} stopOpacity={0.3} />
            <Stop offset="1" stopColor={colors.purple} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={d / 2} cy={d / 2} r={d / 2} fill="url(#halo)" />
      </Svg>
    </Animated.View>
  );
}

export default function MoonCenterScreen() {
  const { t, i18n } = useTranslation();
  const now = useMemo(() => new Date(), []);
  const phase = useMemo(() => getMoonPhase(now), [now]);
  const nextNew = useMemo(() => nextMoonEvent(0, now), [now]);
  const nextFull = useMemo(() => nextMoonEvent(180, now), [now]);
  const [selected, setSelected] = useState<MoonPhaseKey>(phase.key);

  const num = (n: number) => n.toLocaleString(i18n.language);
  const dateFmt = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
  });
  const daysLeft = (d: Date) => Math.max(0, Math.ceil((d.getTime() - now.getTime()) / 86400000));
  const moonSignKey = zodiacSign(moonSignIndex(now)).key;

  const events = [
    { key: 'new', label: t('mooncenter.next_new'), date: nextNew, emoji: '🌑' },
    { key: 'full', label: t('mooncenter.next_full'), date: nextFull, emoji: '🌕' },
  ].sort((a, b) => a.date.getTime() - b.date.getTime());

  return (
    <View className="flex-1 bg-background">
      <AnimatedBackground />
      <SafeAreaView className="flex-1">
        <View className="flex-row items-center px-4 pt-2">
          <TouchableOpacity
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            className="w-10 h-10 rounded-full bg-surface/70 border border-border items-center justify-center"
          >
            <MysticText variant="gold" size="lg">{I18nManager.isRTL ? '›' : '‹'}</MysticText>
          </TouchableOpacity>
          <MysticText variant="gold" size="xs" className="flex-1 text-center tracking-widest uppercase">
            ☽ {t('mooncenter.title')} ☾
          </MysticText>
          <View className="w-10" />
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeIn.duration(900)} className="items-center mb-6">
            <MysticText variant="muted" size="xs" className="uppercase tracking-widest mb-6">
              {t('mooncenter.subtitle')}
            </MysticText>
            <View style={{ width: MOON_SIZE + 70, height: MOON_SIZE + 70, alignItems: 'center', justifyContent: 'center' }}>
              <Halo />
              <MoonDisc elongation={phase.elongation} size={MOON_SIZE} />
            </View>
            <MysticText variant="heading" size="xxl" className="text-center mt-4">
              {t(phase.nameKey)}
            </MysticText>
            <MysticText variant="gold" size="md" className="text-center mt-1">
              {t(`mooncenter.phases.${phase.key}.theme`)}
            </MysticText>
            <View className="flex-row flex-wrap justify-center gap-2 mt-4">
              <Chip>✦ {t('mooncenter.illumination')} {new Intl.NumberFormat(i18n.language, { style: 'percent' }).format(phase.illumination)}</Chip>
              <Chip>{t('mooncenter.cycle_day', { day: num(Math.floor(phase.age) + 1) })}</Chip>
              <Chip>{zodiacSign(moonSignIndex(now)).symbol} {t('astro.moon_in', { sign: t(`astro.signs.${moonSignKey}`) })}</Chip>
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(700).delay(150)} className="flex-row gap-3 mb-5">
            {events.map((ev) => (
              <View key={ev.key} className="flex-1 bg-surface/80 border border-border rounded-3xl p-4 items-center">
                <MysticText style={{ fontSize: 30 }}>{ev.emoji}</MysticText>
                <MysticText variant="gold" size="xs" className="text-center mt-1">{ev.label}</MysticText>
                <MysticText size="xs" className="text-center mt-1">{dateFmt.format(ev.date)}</MysticText>
                <MysticText variant="heading" size="xl" className="mt-2">{num(daysLeft(ev.date))}</MysticText>
                <MysticText variant="muted" size="xs">{t('mooncenter.days_left')}</MysticText>
              </View>
            ))}
          </Animated.View>

          <Card delay={250}>
            <View className="flex-row items-center gap-3 mb-3">
              <MysticText style={{ fontSize: 28 }}>{MOON_EMOJI[selected]}</MysticText>
              <View className="flex-1">
                <MysticText variant="muted" size="xs" className="uppercase tracking-widest">{t('mooncenter.energy')}</MysticText>
                <MysticText variant="gold" size="md">
                  {t(`moon.${selected}`)} · {t(`mooncenter.phases.${selected}.theme`)}
                </MysticText>
              </View>
            </View>
            <Animated.View key={selected} entering={FadeIn.duration(400)}>
              <MysticText size="sm" style={{ lineHeight: 21 }}>{t(`mooncenter.phases.${selected}.meaning`)}</MysticText>
              <View className="mt-4 p-4 rounded-2xl bg-surfaceAlt/70">
                <MysticText variant="muted" size="xs" className="uppercase tracking-widest mb-1">{t('mooncenter.question')}</MysticText>
                <MysticText size="md" style={{ color: colors.goldLight }}>“{t(`mooncenter.phases.${selected}.question`)}”</MysticText>
              </View>
              <View className="mt-3 p-4 rounded-2xl bg-surfaceAlt/70">
                <MysticText variant="muted" size="xs" className="uppercase tracking-widest mb-1">{t('mooncenter.ritual')}</MysticText>
                <MysticText size="sm">🕯️ {t(`mooncenter.phases.${selected}.ritual`)}</MysticText>
              </View>
            </Animated.View>
          </Card>

          <Card delay={350}>
            <MysticText variant="gold" size="md" className="mb-1">{t('mooncenter.cycle')}</MysticText>
            <MysticText variant="muted" size="xs" className="mb-4">{t('mooncenter.tap_hint')}</MysticText>
            <View className="flex-row flex-wrap justify-between" style={{ rowGap: 10 }}>
              {MOON_PHASES.map((key) => {
                const active = key === selected;
                const current = key === phase.key;
                return (
                  <TouchableOpacity
                    key={key}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setSelected(key);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    className={`items-center rounded-2xl py-3 border ${active ? 'bg-purple/30 border-gold' : 'bg-surfaceAlt/60 border-border'}`}
                    style={{ width: '23%' }}
                  >
                    <MysticText style={{ fontSize: 24 }}>{MOON_EMOJI[key]}</MysticText>
                    <MysticText size="xs" numberOfLines={2} className="text-center mt-1 px-1" style={{ fontSize: 10 }}>
                      {t(`moon.${key}`)}
                    </MysticText>
                    {current && (
                      <MysticText variant="gold" style={{ fontSize: 9 }} className="mt-0.5">● {t('mooncenter.now')}</MysticText>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          <MysticText variant="muted" size="xs" className="text-center">{t('astro.disclaimer')}</MysticText>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
