import { Image, Pressable, View, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CARD_IMAGES } from '@constants/cardImages';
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
    backgroundColor: 'rgba(13,17,23,0.82)',
    borderTopWidth: 1,
    borderTopColor: colors.gold + '60',
  },
});
