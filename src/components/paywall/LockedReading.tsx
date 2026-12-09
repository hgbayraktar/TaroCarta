import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { colors } from '../../constants/colors';
import { LockBlur } from '../ui/LockBlur';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { MysticText } from '../ui/MysticText';
import { GoldButton } from '../ui/GoldButton';

interface LockedReadingProps {
  onUnlock: () => void;
  /** Shown when a rewarded ad can grant one more reading today. */
  onWatchAd?: () => void;
  watchingAd?: boolean;
}

/**
 * Shown when today's free AI reading is used: a blurred stand-in reading with a premium CTA.
 * The blurred text is static copy, so showing it costs no AI call.
 */
export function LockedReading({ onUnlock, onWatchAd, watchingAd }: LockedReadingProps) {
  const { t } = useTranslation();

  return (
    <Animated.View entering={FadeInDown.duration(500)} className="w-full gap-4">
      <View className="rounded-2xl border border-gold/40 overflow-hidden bg-surface">
        <View className="p-5 gap-3">
          <MysticText variant="body" size="sm" style={{ lineHeight: 24 }}>
            {t('locked.teaser_1')}
          </MysticText>
          <MysticText variant="body" size="sm" style={{ lineHeight: 24 }}>
            {t('locked.teaser_2')}
          </MysticText>
          <MysticText variant="body" size="sm" style={{ lineHeight: 24 }}>
            {t('locked.teaser_3')}
          </MysticText>
        </View>
        <LockBlur intensity={28} />
        <View style={StyleSheet.absoluteFill} className="items-center justify-center px-6 gap-2">
          <MysticText variant="gold" size="xl">✧</MysticText>
          <MysticText variant="heading" size="md" className="text-center">
            {t('locked.title')}
          </MysticText>
          <MysticText variant="muted" size="xs" style={{ textAlign: 'center' }}>
            {t('locked.subtitle')}
          </MysticText>
        </View>
      </View>
      <GoldButton label={t('locked.cta')} onPress={onUnlock} />
      {onWatchAd ? (
        <TouchableOpacity
          onPress={onWatchAd}
          disabled={watchingAd}
          accessibilityRole="button"
          className="items-center py-3 rounded-2xl border border-gold/50"
        >
          {watchingAd ? (
            <ActivityIndicator color={colors.gold} />
          ) : (
            <MysticText variant="gold" size="sm">▶ {t('locked.watch_ad')}</MysticText>
          )}
        </TouchableOpacity>
      ) : null}
      <MysticText variant="muted" size="xs" style={{ textAlign: 'center' }}>
        {t('locked.come_back')}
      </MysticText>
    </Animated.View>
  );
}
