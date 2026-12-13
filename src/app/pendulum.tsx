import { useState } from 'react';
import { View, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import Animated, {
  FadeIn,
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

import { AnimatedBackground } from '@components/ui/AnimatedBackground';
import { MysticText } from '@components/ui/MysticText';
import { GoldButton } from '@components/ui/GoldButton';
import { ScreenErrorBoundary } from '@components/ui/ScreenErrorBoundary';
import { colors } from '@constants/colors';
import { pendulumAnswer, type PendulumAnswer } from '@constants/runes';
import { ScreenHeader } from '@components/ui/ScreenHeader';

export { ScreenErrorBoundary as ErrorBoundary };

const STRING = 170;
const SWINGS = [26, -24, 21, -18, 15, -12, 9, -6, 3, 0];

export default function PendulumScreen() {
  const { t } = useTranslation();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<PendulumAnswer | null>(null);
  const [swinging, setSwinging] = useState(false);
  const angle = useSharedValue(0);

  // Rotate around the top of the string, not the centre of the view.
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -STRING / 2 }, { rotate: `${angle.value}deg` }, { translateY: STRING / 2 }],
  }));

  function finish() {
    setAnswer(pendulumAnswer());
    setSwinging(false);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function ask() {
    if (swinging) return;
    setAnswer(null);
    setSwinging(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Explicit worklet: the Babel plugin does not workletize a callback inside a ternary, which crashed on the UI thread.
    const onDone = (done?: boolean) => {
      'worklet';
      if (done) runOnJS(finish)();
    };
    angle.value = withSequence(
      ...SWINGS.map((a, i) =>
        withTiming(a, { duration: 420, easing: Easing.inOut(Easing.sin) }, i === SWINGS.length - 1 ? onDone : undefined)
      )
    );
  }

  return (
    <View className="flex-1 bg-background">
      <AnimatedBackground />
      <SafeAreaView className="flex-1">
        <ScreenHeader title={`◈ ${t('pendulum.title')} ◈`} />
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
          <Animated.View entering={FadeInDown.duration(600)} className="items-center mb-4">
            <MysticText variant="heading" size="xxl" className="text-center">{t('pendulum.subtitle')}</MysticText>
            <MysticText variant="muted" size="sm" className="text-center mt-1">{t('pendulum.hint')}</MysticText>
          </Animated.View>

          <View className="items-center" style={{ height: STRING + 70 }}>
            <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: colors.gold }} />
            <Animated.View style={[{ alignItems: 'center', height: STRING + 50 }, style]}>
              <View style={{ width: 2, height: STRING - 20, backgroundColor: colors.goldLight }} />
              <View
                style={{
                  width: 0,
                  height: 0,
                  borderLeftWidth: 22,
                  borderRightWidth: 22,
                  borderTopWidth: 54,
                  borderLeftColor: 'transparent',
                  borderRightColor: 'transparent',
                  borderTopColor: colors.purpleLight,
                  shadowColor: colors.purpleLight,
                  shadowOpacity: 0.9,
                  shadowRadius: 16,
                  shadowOffset: { width: 0, height: 0 },
                }}
              />
            </Animated.View>
          </View>

          {answer && (
            <Animated.View entering={FadeIn.duration(600)} className="items-center bg-surface/80 border border-gold/60 rounded-3xl p-6 mb-5">
              {question.trim() ? (
                <MysticText variant="muted" size="xs" className="text-center mb-2">“{question.trim()}”</MysticText>
              ) : null}
              <MysticText variant="heading" size="xxl" style={{ color: colors.goldLight }}>{t(`pendulum.answers.${answer}.title`)}</MysticText>
              <MysticText size="sm" className="text-center mt-2">{t(`pendulum.answers.${answer}.text`)}</MysticText>
            </Animated.View>
          )}

          <TextInput
            value={question}
            onChangeText={setQuestion}
            placeholder={t('pendulum.placeholder')}
            placeholderTextColor={colors.textMuted}
            maxLength={150}
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: 12,
              padding: 16,
              color: colors.text,
              fontFamily: 'Lato_400Regular',
              fontSize: 14,
              textAlign: 'auto',
              marginBottom: 16,
            }}
          />
          <GoldButton
            label={swinging ? t('pendulum.swinging') : answer ? t('pendulum.again') : t('pendulum.ask')}
            onPress={ask}
          />
          <MysticText variant="muted" size="xs" className="text-center mt-6">{t('pendulum.disclaimer')}</MysticText>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
