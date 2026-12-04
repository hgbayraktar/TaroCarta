import { View } from 'react-native';
import type { ErrorBoundaryProps } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MysticText } from './MysticText';
import { GoldButton } from './GoldButton';

/** Route-level error boundary used by expo-router screens. */
export function ScreenErrorBoundary({ retry }: ErrorBoundaryProps) {
  const { t } = useTranslation();

  return (
    <View className="flex-1 bg-background items-center justify-center px-8 gap-6">
      <MysticText variant="gold" size="xl" className="text-center">
        ☾ ✦ ☽
      </MysticText>
      <MysticText variant="heading" size="lg" className="text-center">
        {t('errors.boundary_title')}
      </MysticText>
      <MysticText variant="muted" size="sm" style={{ textAlign: 'center' }}>
        {t('errors.generic')}
      </MysticText>
      <GoldButton label={t('errors.retry')} onPress={() => void retry()} />
    </View>
  );
}
