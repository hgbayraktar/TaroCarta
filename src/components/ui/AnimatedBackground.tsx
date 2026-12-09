import { useEffect } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';

const STAR_COUNT = 60;

interface Star {
  xRatio: number;
  yRatio: number;
  size: number;
  opacity: number;
  delay: number;
}

const STARS: Star[] = Array.from({ length: STAR_COUNT }, () => ({
  xRatio: Math.random(),
  yRatio: Math.random(),
  size: Math.random() * 2.5 + 0.5,
  opacity: Math.random() * 0.6 + 0.2,
  delay: Math.random() * 3000,
}));

function StarParticle({ star, width, height }: { star: Star; width: number; height: number }) {
  const opacity = useSharedValue(star.opacity);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(star.opacity * 0.2, {
        duration: 2000 + star.delay,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true
    );
  }, []);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        style,
        {
          position: 'absolute',
          left: star.xRatio * width,
          top: star.yRatio * height,
          width: star.size,
          height: star.size,
          borderRadius: star.size / 2,
          backgroundColor: '#F0E6D3',
        },
      ]}
    />
  );
}

export function AnimatedBackground() {
  const { width, height } = useWindowDimensions();
  return (
    <View className="absolute inset-0 bg-background" pointerEvents="none">
      <LinearGradient
        colors={['#1E1442', '#110D24', '#0B0818']}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      {/* Soft nebula glows: violet top-right, rose lower-left, gold hint at the top */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="nebViolet" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#8B5CF6" stopOpacity={0.35} />
            <Stop offset="1" stopColor="#8B5CF6" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="nebRose" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#EC4899" stopOpacity={0.18} />
            <Stop offset="1" stopColor="#EC4899" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="nebGold" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#E9BD68" stopOpacity={0.12} />
            <Stop offset="1" stopColor="#E9BD68" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={width * 0.85} cy={height * 0.18} rx={width * 0.75} ry={height * 0.28} fill="url(#nebViolet)" />
        <Ellipse cx={width * 0.1} cy={height * 0.75} rx={width * 0.7} ry={height * 0.25} fill="url(#nebRose)" />
        <Ellipse cx={width * 0.35} cy={height * 0.02} rx={width * 0.6} ry={height * 0.12} fill="url(#nebGold)" />
      </Svg>
      {STARS.map((star, i) => (
        <StarParticle key={i} star={star} width={width} height={height} />
      ))}
    </View>
  );
}
