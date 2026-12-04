import { Pressable, View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { MysticText } from '../ui/MysticText';
import { colors } from '@constants/colors';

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

/** SVG-style geometric back face pattern */
function CardBack({ compact }: { compact: boolean }) {
  return (
    <View style={styles.face}>
      <View style={styles.backOuter}>
        <View style={styles.backInner}>
          <View style={[styles.backDiamond, compact && styles.backDiamondCompact]} />
          <MysticText variant="gold" size={compact ? 'lg' : 'xxl'} style={styles.backGlyph}>✦</MysticText>
        </View>
      </View>
    </View>
  );
}

/** Front face with gradient placeholder */
function CardFront({
  cardName,
  isReversed,
  compact,
}: {
  cardName?: string;
  isReversed: boolean;
  compact: boolean;
}) {
  return (
    <View style={[styles.face, { transform: [{ rotateZ: isReversed ? '180deg' : '0deg' }] }]}>
      <View style={[styles.frontGradient, compact && styles.frontGradientCompact]}>
        <View style={styles.frontTopBar} />
        <View style={styles.frontCenter}>
          <MysticText variant="gold" size={compact ? 'md' : 'xxl'}>☽ ✦ ☾</MysticText>
        </View>
        <View style={styles.frontBottomBar}>
          {cardName ? (
            <MysticText
              variant="heading"
              size={compact ? 'xs' : 'sm'}
              numberOfLines={3}
              style={{ textAlign: 'center', color: colors.gold }}
            >
              {cardName}
            </MysticText>
          ) : null}
        </View>
      </View>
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
  const rotation = useSharedValue(isRevealed ? 1 : 0);

  const frontStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(rotation.value, [0, 1], [180, 360]);
    return {
      transform: [{ perspective: 1000 }, { rotateY: `${rotateY}deg` }],
      opacity: rotation.value > 0.5 ? 1 : 0,
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(rotation.value, [0, 1], [0, 180]);
    return {
      transform: [{ perspective: 1000 }, { rotateY: `${rotateY}deg` }],
      opacity: rotation.value < 0.5 ? 1 : 0,
    };
  });

  async function handlePress() {
    if (!isRevealed) {
      rotation.value = withTiming(1, { duration: 600, easing: Easing.inOut(Easing.cubic) });
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onPress();
  }

  return (
    <Pressable
      onPress={handlePress}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ expanded: isRevealed }}
      style={dimensions}
    >
      <Animated.View style={[styles.cardFace, dimensions, backStyle]}>
        <CardBack compact={compact} />
      </Animated.View>
      <Animated.View style={[styles.cardFace, dimensions, styles.cardFaceAbsolute, frontStyle]}>
        <CardFront cardName={cardName} isReversed={isReversed} compact={compact} />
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
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.gold,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backOuter: {
    width: '80%',
    height: '82%',
    borderWidth: 1,
    borderColor: colors.gold + '60',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backInner: {
    width: '81%',
    height: '86%',
    borderWidth: 1,
    borderColor: colors.purple + '80',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backDiamond: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderWidth: 1,
    borderColor: colors.gold + '40',
    transform: [{ rotate: '45deg' }],
  },
  backDiamondCompact: {
    width: 30,
    height: 30,
  },
  backGlyph: {
    opacity: 0.8,
  },
  frontGradient: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 14,
    padding: 16,
    justifyContent: 'space-between',
  },
  frontGradientCompact: {
    padding: 8,
  },
  frontTopBar: {
    height: 2,
    backgroundColor: colors.gold + '60',
    borderRadius: 1,
  },
  frontCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  frontBottomBar: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.gold + '40',
    alignItems: 'center',
  },
});
