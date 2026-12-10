import { useEffect, useMemo, type ReactNode } from 'react';
import { View, ScrollView, TouchableOpacity, I18nManager } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';

import { AnimatedBackground } from '@components/ui/AnimatedBackground';
import { MysticText } from '@components/ui/MysticText';
import { CardFront } from '@components/cards/TarotCard';
import { ScreenErrorBoundary } from '@components/ui/ScreenErrorBoundary';
import { colors } from '@constants/colors';
import { useSettingsStore } from '@store/useSettingsStore';
import { getBirthCardKey } from '../utils/numerology';
import {
  zodiacSign,
  sunSignIndex,
  signElement,
  signModality,
  signMatches,
  dailyHoroscope,
  lifePath,
  personalYear,
  personalDay,
  parseBirthDate,
  type Element,
} from '../utils/astrology';

export { ScreenErrorBoundary as ErrorBoundary };

const ELEMENT_GRADIENT: Record<Element, [string, string]> = {
  fire: ['#FF7A45', '#C2185B'],
  earth: ['#8BC34A', '#5D4037'],
  air: ['#4FC3F7', '#7E57C2'],
  water: ['#26C6DA', '#283593'],
};

function Section({ delay, children }: { delay: number; children: ReactNode }) {
  return (
    <Animated.View
      entering={FadeInDown.duration(700).delay(delay)}
      className="bg-surface/80 border border-border rounded-3xl p-5 mb-5"
    >
      {children}
    </Animated.View>
  );
}

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="bg-surfaceAlt/70 rounded-2xl px-3 py-3 items-center" style={{ flexBasis: '47%', flexGrow: 1 }}>
      <MysticText variant="muted" size="xs" className="mb-1 text-center">{label}</MysticText>
      {children}
    </View>
  );
}

function Stars({ label, value }: { label: string; value: number }) {
  return (
    <View className="flex-row items-center justify-between py-1.5">
      <MysticText size="sm">{label}</MysticText>
      <View className="flex-row gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <MysticText key={i} size="md" style={{ color: i <= value ? colors.goldLight : colors.border }}>★</MysticText>
        ))}
      </View>
    </View>
  );
}

/** Birth card with a slow 3D sway, so the hero feels alive. */
function SwayingCard({ cardId }: { cardId: string }) {
  const sway = useSharedValue(-1);
  useEffect(() => {
    sway.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [sway]);
  const style = useAnimatedStyle(() => ({
    transform: [{ perspective: 900 }, { rotateY: `${sway.value * 14}deg` }, { rotateX: `${sway.value * -3}deg` }],
  }));
  return (
    <Animated.View
      style={[
        { width: 170, height: 289, borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: colors.gold },
        { shadowColor: colors.purple, shadowOpacity: 0.8, shadowRadius: 24, shadowOffset: { width: 0, height: 0 } },
        style,
      ]}
    >
      <CardFront cardId={cardId} isReversed={false} compact={false} />
    </Animated.View>
  );
}

export default function BirthProfileScreen() {
  const { t, i18n } = useTranslation();
  const stored = useSettingsStore((s) => s.birthDate);
  const birthDate = parseBirthDate(stored);
  const today = useMemo(() => new Date(), []);
  const num = (n: number) => n.toLocaleString(i18n.language);

  useEffect(() => {
    // Reached without a saved date: send the user back to enter it.
    if (!parseBirthDate(stored) && router.canGoBack()) router.back();
  }, [stored]);

  if (!birthDate) return null;

  const cardKey = getBirthCardKey(birthDate).replace('cards.', '');
  const cardId = cardKey.replace('_', '-');
  const sign = sunSignIndex(birthDate);
  const zodiac = zodiacSign(sign);
  const element = signElement(sign);
  const signName = t(`astro.signs.${zodiac.key}`);
  const horoscope = dailyHoroscope(sign, today);
  const moonName = t(`astro.signs.${zodiacSign(horoscope.moonSign).key}`);
  const life = lifePath(birthDate);
  const year = personalYear(birthDate, today);
  const day = personalDay(birthDate, today);

  const dateFmt = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long' });
  const [sm, sd] = zodiac.start;
  const [em, ed] = zodiacSign(sign + 1).start;
  const range = `${dateFmt.format(new Date(2001, sm - 1, sd))} – ${dateFmt.format(new Date(2001, em - 1, ed - 1))}`;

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
            ✦ {t('astro.title')} ✦
          </MysticText>
          <View className="w-10" />
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
          {/* Birth card hero */}
          <Animated.View entering={FadeInDown.duration(800)} className="items-center mb-6">
            <MysticText variant="muted" size="xs" className="uppercase tracking-widest mb-3">
              {t('astro.birth_card')}
            </MysticText>
            <SwayingCard cardId={cardId} />
            <MysticText variant="heading" size="xl" className="text-center mt-5">
              {t(`cards.${cardKey}`)}
            </MysticText>
            <MysticText variant="body" size="sm" className="text-center mt-3 px-2 italic" style={{ color: colors.purpleLight }}>
              “{t(`astro.lessons.${cardKey}`)}”
            </MysticText>
          </Animated.View>

          <Section delay={150}>
            <View className="gap-3">
              <View className="flex-row gap-3 items-start">
                <MysticText size="lg">✨</MysticText>
                <View className="flex-1">
                  <MysticText variant="gold" size="sm">{t('astro.gift')}</MysticText>
                  <MysticText size="sm">{t(`meanings.${cardKey}_upright`)}</MysticText>
                </View>
              </View>
              <View className="flex-row gap-3 items-start">
                <MysticText size="lg">🌑</MysticText>
                <View className="flex-1">
                  <MysticText variant="gold" size="sm">{t('astro.shadow')}</MysticText>
                  <MysticText size="sm">{t(`meanings.${cardKey}_reversed`)}</MysticText>
                </View>
              </View>
            </View>
          </Section>

          {/* Sun sign */}
          <Section delay={250}>
            <View className="flex-row items-center gap-4 mb-4">
              <LinearGradient
                colors={ELEMENT_GRADIENT[element]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' }}
              >
                <MysticText style={{ fontSize: 40, color: '#FFFFFF' }}>{zodiac.symbol}</MysticText>
              </LinearGradient>
              <View className="flex-1">
                <MysticText variant="muted" size="xs" className="uppercase tracking-widest">{t('astro.sun_sign')}</MysticText>
                <MysticText variant="heading" size="xl">{signName}</MysticText>
                <MysticText variant="muted" size="xs">{range}</MysticText>
              </View>
            </View>
            <MysticText size="sm" className="text-center mb-4" style={{ color: colors.goldLight }}>
              {t(`astro.traits.${zodiac.key}`)}
            </MysticText>
            <View className="flex-row flex-wrap gap-2">
              <Tile label={t('astro.element_label')}>
                <MysticText size="sm">{t(`astro.elements.${element}`)}</MysticText>
              </Tile>
              <Tile label={t('astro.modality_label')}>
                <MysticText size="sm">{t(`astro.modalities.${signModality(sign)}`)}</MysticText>
              </Tile>
              <Tile label={t('astro.ruler_label')}>
                <MysticText size="sm">{t(`astro.planets.${zodiac.ruler}`)}</MysticText>
              </Tile>
              <Tile label={t('astro.lucky_number')}>
                <MysticText variant="gold" size="md">{num(zodiac.luckyNumber)}</MysticText>
              </Tile>
              <Tile label={t('astro.lucky_color')}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: zodiac.luckyColor, borderWidth: 2, borderColor: colors.text }} />
              </Tile>
              <Tile label={t('astro.matches')}>
                <MysticText size="sm" className="text-center">
                  {signMatches(sign).map((m) => `${zodiacSign(m).symbol} ${t(`astro.signs.${zodiacSign(m).key}`)}`).join('  ')}
                </MysticText>
              </Tile>
            </View>
          </Section>

          {/* Daily horoscope */}
          <Section delay={350}>
            <View className="flex-row items-center justify-between mb-3">
              <MysticText variant="gold" size="md" className="flex-1">
                {t('astro.today_title', { sign: signName })}
              </MysticText>
              <View className="px-3 py-1 rounded-full bg-surfaceAlt border border-border">
                <MysticText variant="muted" size="xs">☽ {t('astro.moon_in', { sign: moonName })}</MysticText>
              </View>
            </View>
            <MysticText size="sm" className="mb-2" style={{ lineHeight: 21 }}>
              {t(`astro.mood.${horoscope.mood}`, { moon: moonName })} {t(`astro.focus.${horoscope.focus}`)}
            </MysticText>
            <MysticText size="sm" className="mb-4" style={{ color: colors.goldLight }}>
              ✦ {t(`astro.advice.${horoscope.advice}`)}
            </MysticText>
            <Stars label={t('astro.love')} value={horoscope.love} />
            <Stars label={t('astro.career')} value={horoscope.career} />
            <Stars label={t('astro.energy')} value={horoscope.energy} />
            <View className="flex-row gap-2 mt-4">
              <Tile label={t('astro.lucky_number')}>
                <MysticText variant="gold" size="lg">{num(horoscope.luckyNumber)}</MysticText>
              </Tile>
              <Tile label={t('astro.lucky_hour')}>
                <MysticText variant="gold" size="lg">{`${num(horoscope.luckyHour)}:00`}</MysticText>
              </Tile>
            </View>
          </Section>

          {/* Numerology */}
          <Section delay={450}>
            <MysticText variant="gold" size="md" className="mb-4">{t('astro.numerology')}</MysticText>
            <View className="flex-row items-center gap-4 mb-4">
              <LinearGradient
                colors={[colors.purple, '#C2185B']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ width: 64, height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}
              >
                <MysticText variant="heading" style={{ fontSize: 28, color: '#FFFFFF' }}>{num(life)}</MysticText>
              </LinearGradient>
              <View className="flex-1">
                <MysticText variant="muted" size="xs" className="uppercase tracking-widest">{t('astro.life_path')}</MysticText>
                <MysticText size="sm">{t(`astro.numbers.${life}`)}</MysticText>
              </View>
            </View>
            <View className="flex-row gap-2">
              <Tile label={t('astro.personal_year', { year: today.getFullYear() })}>
                <MysticText variant="gold" size="lg">{num(year)}</MysticText>
                <MysticText variant="muted" size="xs" className="text-center mt-1">
                  {t(`astro.numbers.${year}`).split(' — ')[0]}
                </MysticText>
              </Tile>
              <Tile label={t('astro.personal_day')}>
                <MysticText variant="gold" size="lg">{num(day)}</MysticText>
                <MysticText variant="muted" size="xs" className="text-center mt-1">
                  {t(`astro.numbers.${day}`).split(' — ')[0]}
                </MysticText>
              </Tile>
            </View>
          </Section>

          <MysticText variant="muted" size="xs" className="text-center">{t('astro.disclaimer')}</MysticText>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
