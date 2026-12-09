import { Platform, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';

/**
 * Blur over locked premium content. Android's BlurView without a blur target only tints, which
 * would leave the content readable, so Android gets an opaque veil instead.
 */
export function LockBlur({ intensity }: { intensity: number }) {
  if (Platform.OS === 'android') {
    return <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(13,17,23,0.95)' }]} />;
  }
  return <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />;
}
