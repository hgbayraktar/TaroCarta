import { View, TouchableOpacity, Platform, Alert, ScrollView, I18nManager } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import Animated, {
  FadeIn,
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import { AnimatedBackground } from '@components/ui/AnimatedBackground';
import { MysticText } from '@components/ui/MysticText';
import { GoldButton } from '@components/ui/GoldButton';
import { colors } from '@constants/colors';
import { useSettingsStore } from '@store/useSettingsStore';
import {
  LANGUAGE_OPTIONS,
  changeAppLanguage,
  currentLanguage,
  isRTLLanguage,
  type SupportedLanguage,
} from '../i18n';

type Step = 'welcome' | 'language' | 'intro' | 'tracking';

const INTRO_SLIDES = [
  { glyph: '☽', titleKey: 'onboarding.slide1_title', bodyKey: 'onboarding.slide1_body' },
  { glyph: '✦', titleKey: 'onboarding.slide2_title', bodyKey: 'onboarding.slide2_body' },
  { glyph: '☾', titleKey: 'onboarding.slide3_title', bodyKey: 'onboarding.slide3_body' },
] as const;

function PulsingGlyph() {
  const scale = useSharedValue(0.9);
  const rotation = useSharedValue(0);

  useEffect(() => {
    scale.value = withRepeat(
      withTiming(1.1, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    rotation.value = withRepeat(
      withTiming(360, { duration: 24000, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }, { scale: scale.value }],
  }));

  return (
    <View style={{ width: 180, height: 180, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[
          ringStyle,
          {
            position: 'absolute',
            width: 180,
            height: 180,
            borderRadius: 90,
            borderWidth: 1,
            borderColor: colors.gold + '70',
            borderStyle: 'dashed',
          },
        ]}
      />
      <View
        style={{
          width: 130,
          height: 130,
          borderRadius: 65,
          borderWidth: 1,
          borderColor: colors.purple + '80',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MysticText variant="gold" size="xxl">☽✦☾</MysticText>
      </View>
    </View>
  );
}

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const completeOnboarding = useSettingsStore((s) => s.completeOnboarding);
  const [step, setStep] = useState<Step>('welcome');
  const [slideIndex, setSlideIndex] = useState(0);
  const [language, setLanguage] = useState<SupportedLanguage>(currentLanguage());
  const [finishing, setFinishing] = useState(false);

  async function handleSelectLanguage(code: SupportedLanguage) {
    await Haptics.selectionAsync();
    setLanguage(code);
    await changeAppLanguage(code);
  }

  function handleLanguageContinue() {
    setStep('intro');
  }

  function handleNextSlide() {
    if (slideIndex < INTRO_SLIDES.length - 1) {
      setSlideIndex(slideIndex + 1);
      return;
    }
    // The tracking explainer is about the iOS App Tracking prompt; Android has none.
    if (Platform.OS === 'ios') setStep('tracking');
    else void handleFinish();
  }

  async function handleFinish() {
    setFinishing(true);
    try {
      if (Platform.OS === 'ios') {
        const { requestTrackingPermissionsAsync } = await import('expo-tracking-transparency');
        await requestTrackingPermissionsAsync();
      }
    } catch {
      // tracking prompt unavailable — continue without it
    } finally {
      setFinishing(false);
      completeOnboarding();
      if (I18nManager.isRTL !== isRTLLanguage(language)) {
        Alert.alert('', t('settings.restart_required'));
      }
    }
  }

  const slide = INTRO_SLIDES[slideIndex] ?? INTRO_SLIDES[0];

  return (
    <View className="flex-1 bg-background">
      <AnimatedBackground />
      <SafeAreaView className="flex-1">
        {step === 'welcome' && (
          <Animated.View entering={FadeIn.duration(900)} className="flex-1 items-center justify-center px-8 gap-8">
            <PulsingGlyph />
            <View className="items-center gap-3">
              <MysticText variant="gold" size="sm" className="tracking-widest uppercase">
                {t('onboarding.welcome_kicker')}
              </MysticText>
              <MysticText variant="heading" size="xxl" className="text-center">
                TaroCarta
              </MysticText>
              <MysticText variant="muted" size="sm" style={{ textAlign: 'center', lineHeight: 22 }}>
                {t('onboarding.welcome_body')}
              </MysticText>
            </View>
            <GoldButton label={t('onboarding.begin')} onPress={() => setStep('language')} />
          </Animated.View>
        )}

        {step === 'language' && (
          <Animated.View entering={FadeInDown.duration(600)} className="flex-1 px-6 pt-10">
            <MysticText variant="heading" size="xl" className="text-center mb-2">
              {t('onboarding.language_title')}
            </MysticText>
            <MysticText variant="muted" size="sm" className="mb-6" style={{ textAlign: 'center' }}>
              {t('onboarding.language_subtitle')}
            </MysticText>
            <ScrollView contentContainerClassName="gap-3 pb-6" showsVerticalScrollIndicator={false}>
              {LANGUAGE_OPTIONS.map((option) => {
                const selected = option.code === language;
                return (
                  <TouchableOpacity
                    key={option.code}
                    onPress={() => handleSelectLanguage(option.code)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    className={`flex-row items-center gap-4 rounded-2xl border px-5 py-4 ${
                      selected ? 'border-gold bg-gold/10' : 'border-border bg-surface'
                    }`}
                  >
                    <MysticText size="lg">{option.flag}</MysticText>
                    <MysticText variant={selected ? 'gold' : 'body'} size="md" className="flex-1">
                      {option.label}
                    </MysticText>
                    {selected && <MysticText variant="gold" size="md">✦</MysticText>}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View className="pb-6">
              <GoldButton label={t('onboarding.continue')} onPress={handleLanguageContinue} />
            </View>
          </Animated.View>
        )}

        {step === 'intro' && (
          <View className="flex-1 px-8 justify-center">
            <Animated.View
              key={slideIndex}
              entering={FadeInDown.duration(600)}
              className="items-center gap-6"
            >
              <MysticText variant="gold" size="xxl">{slide.glyph}</MysticText>
              <MysticText variant="heading" size="xl" className="text-center">
                {t(slide.titleKey)}
              </MysticText>
              <MysticText variant="muted" size="md" style={{ textAlign: 'center', lineHeight: 24 }}>
                {t(slide.bodyKey)}
              </MysticText>
            </Animated.View>
            <View className="flex-row justify-center gap-2 mt-10 mb-8">
              {INTRO_SLIDES.map((_, i) => (
                <View
                  key={i}
                  style={{
                    width: i === slideIndex ? 22 : 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: i === slideIndex ? colors.gold : colors.border,
                  }}
                />
              ))}
            </View>
            <GoldButton
              label={slideIndex < INTRO_SLIDES.length - 1 ? t('onboarding.next') : t('onboarding.continue')}
              onPress={handleNextSlide}
            />
          </View>
        )}

        {step === 'tracking' && (
          <Animated.View entering={FadeInDown.duration(600)} className="flex-1 px-8 justify-center gap-6">
            <View className="items-center gap-4">
              <MysticText variant="gold" size="xxl">✧</MysticText>
              <MysticText variant="heading" size="xl" className="text-center">
                {t('onboarding.tracking_title')}
              </MysticText>
              <MysticText variant="muted" size="md" style={{ textAlign: 'center', lineHeight: 24 }}>
                {t('onboarding.tracking_body')}
              </MysticText>
            </View>
            <GoldButton label={t('onboarding.start')} onPress={handleFinish} loading={finishing} />
          </Animated.View>
        )}
      </SafeAreaView>
    </View>
  );
}

