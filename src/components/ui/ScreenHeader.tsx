import type { ReactNode } from 'react';
import { View, TouchableOpacity, I18nManager } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { MysticText } from './MysticText';

/** Back button plus a small centred title, shared by the stand-alone screens. */
export function ScreenHeader({ title }: { title: ReactNode }) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center px-4 pt-2">
      <TouchableOpacity
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        className="w-10 h-10 rounded-full bg-surface/70 border border-border items-center justify-center"
      >
        <MysticText variant="gold" size="lg">{I18nManager.isRTL ? '›' : '‹'}</MysticText>
      </TouchableOpacity>
      <MysticText variant="gold" size="xs" className="flex-1 text-center tracking-widest uppercase">{title}</MysticText>
      <View className="w-10" />
    </View>
  );
}

