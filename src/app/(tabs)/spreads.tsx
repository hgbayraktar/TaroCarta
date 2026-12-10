import { View, ScrollView, TextInput, ActivityIndicator, TouchableOpacity, Share, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useCallback, useEffect, useRef, useState } from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { AnimatedBackground } from '@components/ui/AnimatedBackground';
import { MysticText } from '@components/ui/MysticText';
import { GoldButton } from '@components/ui/GoldButton';
import { TarotCard } from '@components/cards/TarotCard';
import { ThreeCardSpread } from '@components/spread/ThreeCardSpread';
import { CelticCrossSpread } from '@components/spread/CelticCrossSpread';
import { RelationshipSpread } from '@components/spread/RelationshipSpread';
import { GeometricSpread, LayoutPreview } from '@components/spread/GeometricSpread';
import { SpreadResult } from '@components/spread/SpreadResult';
import { RevealedCardList } from '@components/spread/RevealedCardList';
import { NoteModal } from '@components/journal/NoteModal';
import { PaywallModal } from '@components/paywall/PaywallModal';
import { LockedReading } from '@components/paywall/LockedReading';
import { ShareStoryCard } from '@components/share/ShareStoryCard';
import { showInterstitialBeforeReading } from '@services/interstitialAd';
import { showRewardedAd, isRewardedAvailable } from '@services/rewardedAd';
import { getInstallId } from '@services/purchaseService';
import { shareViewAsImage } from '@services/shareImage';
import { FreeLimitError, PremiumLimitError } from '@data/remote/aiService';
import { AdBanner } from '@components/ui/AdBanner';
import { ScreenErrorBoundary } from '@components/ui/ScreenErrorBoundary';

import { performReading, completeReading } from '@domain/usecases';
import { journalRepository } from '@data/repositories/JournalRepository';
import { colors } from '@constants/colors';
import { FREE_LIMITS } from '@constants/plans';
import { SPREADS, getSpread, type SpreadConfig } from '@constants/spreads';
import { useSubscriptionStore } from '@store/useSubscriptionStore';
import { useReadingStore } from '@store/useReadingStore';
import type { DrawnCard, Reading } from '@domain/entities/Reading';

export { ScreenErrorBoundary as ErrorBoundary };

type Phase = 'idle' | 'drawing' | 'result';
type SpreadKey = SpreadConfig['key'];

const DEFAULT_SPREAD: SpreadKey = 'three_card';

export default function SpreadsScreen() {
  const { t, i18n } = useTranslation();
  const params = useLocalSearchParams<{ type?: string }>();

  const isPremium = useSubscriptionStore((s) => s.isPremium);
  const { readingsToday, refreshDailyCount, canRead, consumeReading, rewardsLeft, grantBonus } = useReadingStore();

  const [paywallVisible, setPaywallVisible] = useState(false);
  const [spreadType, setSpreadType] = useState<SpreadKey>(
    getSpread(params.type)?.key ?? DEFAULT_SPREAD
  );
  const [phase, setPhase] = useState<Phase>('idle');
  const [question, setQuestion] = useState('');
  const [reading, setReading] = useState<Reading | null>(null);
  const [revealedIndices, setRevealedIndices] = useState<Set<number>>(new Set());
  const [aiInterpretation, setAiInterpretation] = useState<string | null>(null);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [journalEntryId, setJournalEntryId] = useState<string | null>(null);
  const [noteModalVisible, setNoteModalVisible] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [locked, setLocked] = useState(false);
  const [watchingAd, setWatchingAd] = useState(false);
  const storyRef = useRef<View>(null);

  const currentSpread = getSpread(spreadType) ?? SPREADS[1]!;
  const allRevealed = reading !== null && revealedIndices.size === reading.cards.length;
  const remaining = Math.max(0, FREE_LIMITS.readingsPerDay - readingsToday);

  useFocusEffect(
    useCallback(() => {
      refreshDailyCount();
    }, [refreshDailyCount])
  );

  useEffect(() => {
    const requested = getSpread(params.type);
    if (requested) {
      resetReading();
      setSpreadType(requested.key);
    }
  }, [params.type]);

  function resetReading() {
    setPhase('idle');
    setReading(null);
    setRevealedIndices(new Set());
    setAiInterpretation(null);
    setError(null);
    setJournalEntryId(null);
    setNoteSaved(false);
    setLocked(false);
  }

  function handleBegin() {
    if (currentSpread.premium && !isPremium) {
      setPaywallVisible(true);
      return;
    }
    const newReading = performReading.execute(spreadType, question.trim() || undefined);
    setReading(newReading);
    setRevealedIndices(new Set());
    setAiInterpretation(null);
    setError(null);
    setJournalEntryId(null);
    setNoteSaved(false);
    setPhase('drawing');
  }

  function handleCardPress(index: number) {
    setRevealedIndices((prev) => new Set([...prev, index]));
  }

  async function handleGetInterpretation(afterReward = false) {
    if (!reading) return;
    if (!canRead(isPremium)) {
      setLocked(true);
      return;
    }
    setIsLoadingAI(true);
    setError(null);
    try {
      // No interstitial right after a rewarded ad.
      if (!isPremium && !afterReward) await showInterstitialBeforeReading();
      const result = await completeReading.execute({
        readingId: reading.id,
        cards: reading.cards,
        spreadType: reading.spreadType,
        question: reading.question,
        language: i18n.language,
        afterReward,
      });
      if (!isPremium) consumeReading();
      setAiInterpretation(result.interpretation);
      setJournalEntryId(result.journalEntryId);
      setPhase('result');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (e instanceof FreeLimitError) {
        consumeReading();
        setLocked(true);
      } else {
        setError(t(e instanceof PremiumLimitError ? 'errors.premium_limit' : 'errors.ai_failed'));
      }
    } finally {
      setIsLoadingAI(false);
    }
  }

  async function handleWatchAd() {
    setWatchingAd(true);
    const earned = await showRewardedAd(await getInstallId());
    setWatchingAd(false);
    if (!earned) {
      Alert.alert('', t('locked.ad_unavailable'));
      return;
    }
    grantBonus();
    setLocked(false);
    await handleGetInterpretation(true);
  }

  function handleNewReading() {
    resetReading();
    setQuestion('');
  }

  async function handleShare() {
    if (!reading || !aiInterpretation) return;
    try {
      if (await shareViewAsImage(storyRef)) return;
    } catch {
      // fall back to text sharing
    }
    const cardNames = reading.cards
      .map((dc) => t(dc.card.nameKey) + (dc.isReversed ? ` (${t('card.reversed')})` : ''))
      .join(', ');
    await Share.share({
      message: `✦ TaroCarta — ${t(currentSpread.labelKey)}\n${cardNames}\n\n${aiInterpretation}\n\n— TaroCarta`,
    });
  }

  async function handleSaveNote(note: string, mood: string | null) {
    if (!journalEntryId) return;
    await journalRepository.updateNote(journalEntryId, note, mood ?? undefined);
    setNoteModalVisible(false);
    setNoteSaved(true);
  }

  function renderSpread(cards: DrawnCard[]) {
    switch (reading?.spreadType) {
      case 'single': {
        const dc = cards[0];
        if (!dc) return null;
        return (
          <TarotCard
            cardId={dc.card.id}
            isRevealed={revealedIndices.has(0)}
            isReversed={dc.isReversed}
            cardName={revealedIndices.has(0) ? t(dc.card.nameKey) : undefined}
            onPress={() => handleCardPress(0)}
            accessibilityLabel={
              revealedIndices.has(0)
                ? t('accessibility.card_revealed', { name: t(dc.card.nameKey) })
                : t('accessibility.card_face_down')
            }
          />
        );
      }
      case 'three_card':
        return cards.length === 3 ? (
          <ThreeCardSpread
            cards={cards as [DrawnCard, DrawnCard, DrawnCard]}
            revealedIndices={revealedIndices}
            onCardPress={handleCardPress}
          />
        ) : null;
      case 'celtic_cross':
        return (
          <CelticCrossSpread
            cards={cards}
            revealedIndices={revealedIndices}
            onCardPress={handleCardPress}
          />
        );
      case 'relationship':
        return (
          <RelationshipSpread
            cards={cards}
            revealedIndices={revealedIndices}
            onCardPress={handleCardPress}
          />
        );
      default: {
        const layout = getSpread(reading?.spreadType)?.layout;
        return layout ? (
          <GeometricSpread cards={cards} layout={layout} revealedIndices={revealedIndices} onCardPress={handleCardPress} />
        ) : null;
      }
    }
  }

  return (
    <View className="flex-1 bg-background">
      <AnimatedBackground />
      <SafeAreaView className="flex-1" edges={['top']}>
        <ScrollView
          contentContainerClassName="flex-grow px-6 py-8"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View entering={FadeInDown.duration(600)} className="items-center w-full mb-6">
            <MysticText variant="gold" size="sm" className="mb-1 tracking-widest uppercase">
              {t('tabs.spreads')}
            </MysticText>
            <MysticText variant="heading" size="xl" className="text-center">
              {t(currentSpread.labelKey)}
            </MysticText>
          </Animated.View>

          {phase === 'idle' && (
            <Animated.View
              entering={FadeInDown.duration(700).delay(150)}
              className="items-center w-full gap-5"
            >
              <View className="w-full flex-row items-center gap-4 bg-surface/80 border border-border rounded-3xl p-4">
                {currentSpread.layout && (
                  <View className="w-20 h-20 rounded-2xl bg-surfaceAlt items-center justify-center">
                    <LayoutPreview layout={currentSpread.layout} size={56} />
                  </View>
                )}
                <View className="flex-1">
                  <MysticText variant="body" size="sm">{t(currentSpread.descKey)}</MysticText>
                  <MysticText variant="muted" size="xs" className="mt-1">
                    {t('spread.card_count', { count: currentSpread.cardCount })}
                    {currentSpread.premium && !isPremium ? ` · ✧ ${t('spread.premium_badge')}` : ''}
                  </MysticText>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => {
                  void Haptics.selectionAsync();
                  router.push('/explore');
                }}
                accessibilityRole="button"
                className="px-5 py-2.5 rounded-full border border-gold bg-gold/10"
              >
                <MysticText variant="gold" size="sm">✦ {t('catalog.change')}</MysticText>
              </TouchableOpacity>

              <TextInput
                value={question}
                onChangeText={setQuestion}
                placeholder={
                  spreadType === 'relationship'
                    ? t('relationship.placeholder')
                    : t('spread.question_placeholder')
                }
                placeholderTextColor={colors.textMuted}
                multiline
                maxLength={200}
                style={{
                  width: '100%',
                  minHeight: 80,
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: 12,
                  padding: 16,
                  color: colors.text,
                  fontFamily: 'Lato_400Regular',
                  fontSize: 14,
                  textAlignVertical: 'top',
                  textAlign: 'auto',
                }}
              />
              <GoldButton label={t('spread.begin')} onPress={handleBegin} />

              {!isPremium && (
                <TouchableOpacity onPress={() => setPaywallVisible(true)} className="py-1">
                  <MysticText variant="muted" size="xs" style={{ textAlign: 'center' }}>
                    {t('home.ai_left', { count: remaining, total: FREE_LIMITS.readingsPerDay })}
                  </MysticText>
                </TouchableOpacity>
              )}
            </Animated.View>
          )}

          {phase === 'drawing' && reading && (
            <Animated.View entering={FadeInDown.duration(700)} className="items-center w-full gap-6">
              {!allRevealed && (
                <MysticText variant="muted" size="sm" style={{ textAlign: 'center' }}>
                  {t('spread.tap_to_reveal')}
                </MysticText>
              )}

              {renderSpread(reading.cards)}

              <RevealedCardList cards={reading.cards} revealedIndices={revealedIndices} />

              {allRevealed && (
                <View className="w-full items-center gap-4 mt-2">
                  {isLoadingAI ? (
                    <View className="items-center gap-3">
                      <ActivityIndicator color={colors.gold} size="large" />
                      <MysticText variant="muted" size="sm">
                        {t('spread.loading_ai')}
                      </MysticText>
                    </View>
                  ) : locked ? (
                    <LockedReading
                      onUnlock={() => setPaywallVisible(true)}
                      onWatchAd={isRewardedAvailable() && rewardsLeft() > 0 ? handleWatchAd : undefined}
                      watchingAd={watchingAd}
                    />
                  ) : (
                    <>
                      {error && (
                        <MysticText variant="muted" size="sm" style={{ textAlign: 'center' }}>
                          {error}
                        </MysticText>
                      )}
                      <GoldButton
                        label={error ? t('errors.retry') : t('spread.get_interpretation')}
                        onPress={() => handleGetInterpretation()}
                      />
                    </>
                  )}
                </View>
              )}
            </Animated.View>
          )}

          {phase === 'result' && reading && aiInterpretation && (
            <Animated.View entering={FadeInDown.duration(700)} className="w-full gap-4">
              <MysticText variant="gold" size="lg" className="text-center mb-2">
                {t('spread.interpretation_title')}
              </MysticText>

              <View className="bg-surface rounded-2xl border border-gold/40 overflow-hidden">
                <SpreadResult cards={reading.cards} interpretation={aiInterpretation} />
              </View>

              <MysticText variant="gold" size="xs" className="text-center">
                {t('journal.saved')}
              </MysticText>

              <View className="gap-3 mt-2">
                <TouchableOpacity onPress={handleShare} className="items-center py-1">
                  <MysticText variant="muted" size="xs">{t('home.share_button')}</MysticText>
                </TouchableOpacity>

                {journalEntryId && !noteSaved && (
                  <GoldButton label={t('journal.add_note')} onPress={() => setNoteModalVisible(true)} />
                )}
                <GoldButton label={t('spread.new_reading')} onPress={handleNewReading} />
              </View>
            </Animated.View>
          )}
        </ScrollView>
      </SafeAreaView>

      {reading && aiInterpretation && (
        <View style={{ position: 'absolute', left: -10000, top: 0 }} pointerEvents="none">
          <ShareStoryCard
            ref={storyRef}
            cards={reading.cards}
            title={t(currentSpread.labelKey)}
            interpretation={aiInterpretation}
          />
        </View>
      )}

      <AdBanner />

      <PaywallModal
        visible={paywallVisible}
        onClose={() => setPaywallVisible(false)}
        onSuccess={() => {
          setPaywallVisible(false);
          setLocked(false);
        }}
      />

      <NoteModal
        visible={noteModalVisible}
        onClose={() => setNoteModalVisible(false)}
        onSave={handleSaveNote}
      />
    </View>
  );
}
