import { Linking, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { MysticText } from './MysticText';

/** Lets users flag an AI reading (required by Google Play's AI-generated content policy). */
export function ReportAIButton({ text }: { text: string }) {
  const { t } = useTranslation();
  const subject = encodeURIComponent('TaroCarta: AI reading report');
  // mail clients cap URL length, so only the start of the reading is quoted
  const body = encodeURIComponent(`${t('common.report_ai_body')}\n\n---\n${text.slice(0, 1200)}`);

  return (
    <TouchableOpacity
      onPress={() => Linking.openURL(`mailto:support@tarocarta.com?subject=${subject}&body=${body}`).catch(() => {})}
      accessibilityRole="link"
      accessibilityLabel={t('common.report_ai')}
      className="items-center py-2"
    >
      <MysticText variant="muted" size="xs">⚑ {t('common.report_ai')}</MysticText>
    </TouchableOpacity>
  );
}
