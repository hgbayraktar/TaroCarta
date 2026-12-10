import { TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { getMoonPhase } from '../../utils/moonPhase';
import { MysticText } from './MysticText';

/** Current moon phase chip; opens the Moon Center. */
export function MoonPhaseWidget() {
  const { t } = useTranslation();
  const phase = getMoonPhase();

  return (
    <TouchableOpacity
      onPress={() => router.push('/moon')}
      accessibilityRole="button"
      accessibilityLabel={t('mooncenter.title')}
      className="flex-row items-center gap-2 mb-3 px-3 py-1.5 rounded-full bg-surface/60 border border-gold/40 self-center"
    >
      <MysticText size="sm">{phase.symbol}</MysticText>
      <MysticText variant="gold" size="xs" className="tracking-wide">
        {t(phase.nameKey)} ›
      </MysticText>
    </TouchableOpacity>
  );
}
