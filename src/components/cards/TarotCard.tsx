import { useEffect, useMemo } from 'react';
import { Image, Pressable, View, StyleSheet, PanResponder } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CARD_IMAGES } from '@constants/cardImages';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { MysticText } from '../ui/MysticText';
import { colors } from '@constants/colors';
import { useSettingsStore } from '@store/useSettingsStore';
import { CardBackArt } from './CardBackArt';

interface TarotCardProps {
  cardId: string;
  isRevealed: boolean;
  isReversed: boolean;
  cardName?: string;
  onPress: () => void;
  accessibilityLabel: string;
  size?: 'md' | 'lg';
}

const CARD_SIZES = {
  lg: { width: 200, height: 340 },
  md: { width: 104, height: 176 },
} as const;

/** Face-down side in the design the user picked in their profile. */
function CardBack() {
  const design = useSettingsStore((s) => s.cardBack);
  return (
    <View style={styles.face}>
      <CardBackArt design={design} />
    </View>
  );
}

/** Front face: card artwork (upside down when reversed, as in a physical reading) plus an upright label. */
export function CardFront({
  cardId,
  cardName,
  isReversed,
  compact,
}: {
  cardId: string;
  cardName?: string;
  isReversed: boolean;
  compact: boolean;
}) {
  const { t } = useTranslation();
  const image = CARD_IMAGES[cardId];
  return (
    <View style={styles.face}>
      {image ? (
        <Image
          source={image}
          resizeMode="cover"
          style={[styles.art, isReversed && { transform: [{ rotate: '180deg' }] }]}
        />
      ) : (
        <MysticText variant="gold" size={compact ? 'md' : 'xxl'}>☽ ✦ ☾</MysticText>
      )}
      {cardName ? (
        <View style={styles.label}>
          <MysticText
            variant="heading"
            size="xs"
            numberOfLines={2}
            style={{ textAlign: 'center', color: colors.gold, fontSize: compact ? 9 : 12 }}
          >
            {cardName}
            {isReversed ? `\n↻ ${t('card.reversed')}` : ''}
          </MysticText>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Flippable tarot card with Y-axis 180° Reanimated 3 animation.
 * Triggers haptic feedback on reveal.
 */
export function TarotCard({
  cardId,
  isRevealed,
  isReversed,
  cardName,
  onPress,
  accessibilityLabel,
  size = 'lg',
}: TarotCardProps) {
  const dimensions = CARD_SIZES[size];
  const compact = size === 'md';
  // 0 = face down, 1 = face up after a 1.5-turn spin.
  const spin = useSharedValue(isRevealed ? 1 : 0);
  const extraTurn = useSharedValue(0);
  const tiltX = useSharedValue(0);
  const tiltY = useSharedValue(0);
  const lift = useSharedValue(1);

  useEffect(() => {
    if (!isRevealed) spin.value = 0;
  }, [isRevealed, spin]);

  const angle = () => {
    'worklet';
    return spin.value * 540 + extraTurn.value + tiltY.value;
  };

  const backStyle = useAnimatedStyle(() => {
    const a = angle();
    return {
      transform: [{ perspective: 1000 }, { scale: lift.value }, { rotateX: `${tiltX.value}deg` }, { rotateY: `${a}deg` }],
      opacity: Math.cos((a * Math.PI) / 180) > 0 ? 1 : 0,
    };
  });

  const frontStyle = useAnimatedStyle(() => {
    const a = angle() + 180;
    return {
      transform: [{ perspective: 1000 }, { scale: lift.value }, { rotateX: `${tiltX.value}deg` }, { rotateY: `${a}deg` }],
      opacity: Math.cos((a * Math.PI) / 180) > 0 ? 1 : 0,
    };
  });

  // Drag to tilt the card in 3D; a fast horizontal flick spins it a full turn.
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderMove: (_, g) => {
          tiltY.value = Math.max(-35, Math.min(35, g.dx / 4));
          tiltX.value = Math.max(-20, Math.min(20, -g.dy / 6));
        },
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.vx) > 1.1) {
            extraTurn.value = withTiming(extraTurn.value + (g.vx > 0 ? 360 : -360), {
              duration: 900,
              easing: Easing.out(Easing.cubic),
            });
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          tiltY.value = withSpring(0, { damping: 12 });
          tiltX.value = withSpring(0, { damping: 12 });
        },
        onPanResponderTerminate: () => {
          tiltY.value = withSpring(0);
          tiltX.value = withSpring(0);
        },
      }),
    [tiltX, tiltY, extraTurn]
  );

  async function handlePress() {
    if (!isRevealed) {
      spin.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) });
      lift.value = withSequence(withTiming(1.12, { duration: 450 }), withSpring(1, { damping: 10 }));
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onPress();
  }

  return (
    <Pressable
      {...pan.panHandlers}
      onPress={handlePress}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ expanded: isRevealed }}
      style={dimensions}
    >
      <Animated.View style={[styles.cardFace, dimensions, backStyle]}>
        <CardBack />
      </Animated.View>
      <Animated.View style={[styles.cardFace, dimensions, styles.cardFaceAbsolute, frontStyle]}>
        <CardFront cardId={cardId} cardName={cardName} isReversed={isReversed} compact={compact} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cardFace: {
    borderRadius: 16,
    overflow: 'hidden',
    backfaceVisibility: 'hidden',
  },
  cardFaceAbsolute: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  face: {
    flex: 1,
    alignSelf: 'stretch',
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.gold,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  art: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    borderRadius: 14,
  },
  label: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingVertical: 4,
    paddingHorizontal: 4,
    backgroundColor: 'rgba(17,13,36,0.82)',
    borderTopWidth: 1,
    borderTopColor: colors.gold + '60',
  },
});
