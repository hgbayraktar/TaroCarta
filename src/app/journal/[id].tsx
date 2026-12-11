import { View, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ReportAIButton } from '@components/ui/ReportAIButton';
import { useEffect, useRef, useState } from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';

import { AnimatedBackground } from '@components/ui/AnimatedBackground';
import { MysticText } from '@components/ui/MysticText';
import { GoldButton } from '@components/ui/GoldButton';
import { NoteModal } from '@components/journal/NoteModal';
import { ScreenErrorBoundary } from '@components/ui/ScreenErrorBoundary';

import { journalRepository } from '@data/repositories/JournalRepository';
import { cardRepository } from '@data/repositories/CardRepository';
import { SPREAD_LABEL_KEYS } from '@constants/spreads';
import { colors } from '@constants/colors';
import type { JournalEntry } from '@domain/entities/JournalEntry';

export { ScreenErrorBoundary as ErrorBoundary };

export default function JournalDetailScreen() {
  const { t, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const shareRef = useRef<View>(null);

  const [entry, setEntry] = useState<JournalEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [noteModalVisible, setNoteModalVisible] = useState(false);

  useEffect(() => {
    if (!id) return;
    journalRepository
      .getEntryById(id)
      .then((found) => setEntry(found ?? null))
      .catch(() => setEntry(null))
      .finally(() => setLoading(false));
  }, [id]);

  function handleBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/journal');
  }

  function handleDelete() {
    if (!entry) return;
    Alert.alert(t('journal.delete_title'), t('journal.delete_confirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('journal.delete'),
        style: 'destructive',
        onPress: async () => {
          await journalRepository.deleteEntry(entry.id);
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          handleBack();
        },
      },
    ]);
  }

  async function handleShareImage() {
    if (!shareRef.current) return;
    setSharing(true);
    try {
      const uri = await captureRef(shareRef, { format: 'png', quality: 1, result: 'tmpfile' });
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('', t('errors.share_unavailable'));
        return;
      }
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
    } catch {
      Alert.alert('', t('errors.generic'));
    } finally {
      setSharing(false);
    }
  }

  async function handleSaveNote(note: string, mood: string | null) {
    if (!entry) return;
    await journalRepository.updateNote(entry.id, note, mood ?? undefined);
    setEntry({ ...entry, note, mood: mood ?? undefined });
    setNoteModalVisible(false);
  }

  const spreadLabel = entry?.spreadType ? t(SPREAD_LABEL_KEYS[entry.spreadType]) : t('journal.reading');
  const cards = entry?.cards ?? [];

  return (
    <View className="flex-1 bg-background">
      <AnimatedBackground />
      <SafeAreaView className="flex-1">
        <View className="flex-row items-center justify-between px-4 py-2">
          <TouchableOpacity onPress={handleBack} hitSlop={12} accessibilityRole="button" className="px-2 py-2">
            <MysticText variant="gold" size="md">{t('common.back')}</MysticText>
          </TouchableOpacity>
          {entry && (
            <TouchableOpacity onPress={handleDelete} hitSlop={12} accessibilityRole="button" className="px-2 py-2">
              <MysticText variant="muted" size="sm">{t('journal.delete')}</MysticText>
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={colors.gold} size="large" />
          </View>
        ) : !entry ? (
          <View className="flex-1 items-center justify-center px-8">
            <MysticText variant="muted" size="sm" style={{ textAlign: 'center' }}>
              {t('journal.not_found')}
            </MysticText>
          </View>
        ) : (
          <ScrollView contentContainerClassName="px-6 pb-10" showsVerticalScrollIndicator={false}>
            <Animated.View entering={FadeInDown.duration(500)}>
              <View ref={shareRef} collapsable={false} className="bg-background rounded-3xl border border-gold/40 p-6 gap-5">
                <View className="items-center gap-1">
                  <MysticText variant="gold" size="sm" className="tracking-widest uppercase">
                    ☽ TaroCarta ☾
                  </MysticText>
                  <MysticText variant="heading" size="lg" className="text-center">
                    {spreadLabel}
                  </MysticText>
                  <MysticText variant="muted" size="xs">
                    {entry.createdAt.toLocaleDateString(i18n.language, {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </MysticText>
                </View>

                {entry.question ? (
                  <MysticText variant="body" size="sm" style={{ textAlign: 'center', fontStyle: 'italic' }}>
                    “{entry.question}”
                  </MysticText>
                ) : null}

                <View className="gap-3">
                  {cards.map((c, index) => {
                    const card = cardRepository.getCardById(c.id);
                    if (!card) return null;
                    return (
                      <View key={`${c.id}-${index}`} className="bg-surface rounded-2xl border border-border p-4 gap-1">
                        {c.position ? (
                          <MysticText variant="muted" size="xs" className="uppercase tracking-widest">
                            {t(c.position)}
                          </MysticText>
                        ) : null}
                        <MysticText variant="gold" size="md">
                          {t(card.nameKey)}
                          {c.isReversed ? ` · ${t('card.reversed')}` : ''}
                        </MysticText>
                        <MysticText variant="body" size="xs" style={{ lineHeight: 18 }}>
                          {t(c.isReversed ? card.reversedMeaningKey : card.uprightMeaningKey)}
                        </MysticText>
                      </View>
                    );
                  })}
                </View>

                {entry.interpretation ? (
                  <View className="gap-2">
                    <MysticText variant="gold" size="md" className="text-center">
                      {t('spread.interpretation_title')}
                    </MysticText>
                    <MysticText variant="body" size="sm" style={{ lineHeight: 24 }}>
                      {entry.interpretation}
                    </MysticText>
                    <ReportAIButton text={entry.interpretation} />
                  </View>
                ) : null}
              </View>
            </Animated.View>

            <Animated.View entering={FadeInDown.duration(500).delay(150)} className="mt-6 gap-3">
              <View className="bg-surface rounded-2xl border border-border p-4 gap-2">
                <View className="flex-row items-center justify-between">
                  <MysticText variant="gold" size="sm">{t('journal.your_note')}</MysticText>
                  {entry.mood ? <MysticText size="md">{entry.mood}</MysticText> : null}
                </View>
                <MysticText variant="body" size="sm" style={{ lineHeight: 20 }}>
                  {entry.note || t('journal.no_note')}
                </MysticText>
                <TouchableOpacity onPress={() => setNoteModalVisible(true)} className="pt-1">
                  <MysticText variant="muted" size="xs">{t('journal.edit_note')} →</MysticText>
                </TouchableOpacity>
              </View>

              <GoldButton label={t('journal.share_image')} onPress={handleShareImage} loading={sharing} />
            </Animated.View>
          </ScrollView>
        )}
      </SafeAreaView>

      <NoteModal
        visible={noteModalVisible}
        onClose={() => setNoteModalVisible(false)}
        onSave={handleSaveNote}
      />
    </View>
  );
}
