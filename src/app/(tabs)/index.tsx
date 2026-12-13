import { View, ScrollView, Modal, ActivityIndicator, TouchableOpacity, Share, Alert, AppState } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ReportAIButton } from '@components/ui/ReportAIButton';
import { useCallback, useEffect, useRef, useState } from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { AnimatedBackground } from '@components/ui/AnimatedBackground';
import { MysticText } from '@components/ui/MysticText';
import { GoldButton } from '@components/ui/GoldButton';
import { CardDeck } from '@components/cards/CardDeck';
import { CardReveal } from '@components/cards/CardReveal';
import { MoonPhaseWidget } from '@components/ui/MoonPhaseWidget';

import { getDailyCard, completeReading } from '@domain/usecases';
import { cardRepository } from '@data/repositories/CardRepository';
import { journalRepository } from '@data/repositories/JournalRepository';
import { generateId } from '@data/local/database';
import { colors } from '@constants/colors';
import { FREE_LIMITS } from '@constants/plans';
import { useCardStore } from '@store/useCardStore';
import { useReadingStore } from '@store/useReadingStore';
import { useSubscriptionStore } from '@store/useSubscriptionStore';
import { PaywallModal } from '@components/paywall/PaywallModal';
import { LockedReading } from '@components/paywall/LockedReading';
import { ShareStoryCard } from '@components/share/ShareStoryCard';
import { showInterstitialBeforeReading } from '@services/interstitialAd';
import { showRewardedAd, isRewardedAvailable } from '@services/rewardedAd';
import { getInstallId } from '@services/purchaseService';
import { shareViewAsImage } from '@services/shareImage';
import { FreeLimitError, PremiumLimitError } from '@data/remote/aiService';
import { useStreakStore } from '@store/useStreakStore';
import { useSettingsStore } from '@store/useSettingsStore';
import { parseBirthDate, sunSignIndex, zodiacSign } from '../../utils/astrology';
import { AdBanner } from '@components/ui/AdBanner';
import { NoteModal } from '@components/journal/NoteModal';
import { ScreenErrorBoundary } from '@components/ui/ScreenErrorBoundary';
import type { DrawnCard } from '@domain/entities/Reading';

export { ScreenErrorBoundary as ErrorBoundary };

const QUICK_SPREADS = [
  { type: 'single', labelKey: 'spread.type_single', glyph: '✦' },
  { type: 'three_card', labelKey: 'spread.type_three', glyph: '✦✦✦' },
  { type: 'celtic_cross', labelKey: 'spread.type_celtic', glyph: '✠' },
] as const;

function todayStamp(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
}

const YES_CARD_IDS = new Set([
  'major_01','major_03','major_06','major_07','major_08','major_10',
  'major_11','major_14','major_17','major_19','major_20','major_21',
  'wands_01','wands_03','wands_06','wands_08','cups_01','cups_02',
  'cups_03','cups_09','cups_10','pentacles_01','pentacles_03',
  'pentacles_06','pentacles_09','pentacles_10',
]);

function getYesNo(drawnCard: DrawnCard): boolean {
  const baseYes = YES_CARD_IDS.has(drawnCard.card.id);
  return drawnCard.isReversed ? !baseYes : baseYes;
}

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const { dailyCard, setDailyCard, revealedCardIds, revealCard } = useCardStore();
  const {
    aiInterpretation,
    setAIInterpretation,
    isLoadingAI,
    setIsLoadingAI,
    clearReading,
    readingsToday,
    refreshDailyCount,
    canRead,
    consumeReading,
    rewardsLeft,
    grantBonus,
  } = useReadingStore();

  const isPremium = useSubscriptionStore((s) => s.isPremium);
  const [paywallVisible, setPaywallVisible] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [noteModalVisible, setNoteModalVisible] = useState(false);
  const [journalEntryId, setJournalEntryId] = useState<string | null>(null);
  const [noteSaved, setNoteSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardDay, setCardDay] = useState(todayStamp());

  const [yesNoCard, setYesNoCard] = useState<DrawnCard | null>(null);
  const [yesNoVisible, setYesNoVisible] = useState(false);
  const [locked, setLocked] = useState(false);
  const [watchingAd, setWatchingAd] = useState(false);
  const storyRef = useRef<View>(null);
  const { current: streak, checkIn } = useStreakStore();
  const birth = parseBirthDate(useSettingsStore((s) => s.birthDate));
  const birthSign = birth ? sunSignIndex(birth) : null;

  const remaining = Math.max(0, FREE_LIMITS.readingsPerDay - readingsToday);

  useEffect(() => {
    const card = getDailyCard.execute();
    const isReversed = new Date().getDate() % 3 === 0;
    const drawnCard: DrawnCard = { card, isReversed };
    setDailyCard(drawnCard);
    clearReading();
    setJournalEntryId(null);
    setNoteSaved(false);
  }, [cardDay]);

  const onVisit = useCallback(() => {
    refreshDailyCount();
    checkIn();
    const stamp = todayStamp();
    setCardDay((prev) => (prev === stamp ? prev : stamp));
  }, [refreshDailyCount, checkIn]);

  useFocusEffect(onVisit);

  // iOS resumes the app from memory without a focus event, so a new day is also caught here.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') onVisit();
    });
    return () => sub.remove();
  }, [onVisit]);

  const isRevealed = dailyCard ? revealedCardIds.has(dailyCard.card.id) : false;

  function handleCardPress() {
    if (dailyCard && !isRevealed) {
      revealCard(dailyCard.card.id);
    }
  }

  async function handleGetInterpretation(afterReward = false) {
    if (!dailyCard) return;
    if (aiInterpretation) {
      setModalVisible(true);
      return;
    }
    setModalVisible(true);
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
        readingId: generateId(),
        cards: [dailyCard],
        spreadType: 'daily',
        language: i18n.language,
        afterReward,
      });
      if (!isPremium) consumeReading();
      setAIInterpretation(result.interpretation);
      setJournalEntryId(result.journalEntryId);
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

  function handleQuickSpread(type: (typeof QUICK_SPREADS)[number]['type']) {
    router.push({ pathname: '/spreads', params: { type } });
  }

  function handleCloseModal() {
    setModalVisible(false);
  }

  async function handleShare() {
    if (!dailyCard || !aiInterpretation) return;
    try {
      if (await shareViewAsImage(storyRef)) return;
    } catch {
      // fall back to text sharing
    }
    const cardName = t(dailyCard.card.nameKey);
    const reversed = dailyCard.isReversed ? ` (${t('card.reversed')})` : '';
    await Share.share({
      message: `✦ TaroCarta — ${cardName}${reversed}\n\n${aiInterpretation}\n\n— TaroCarta`,
    });
  }

  async function handleSaveNote(note: string, mood: string | null) {
    if (!journalEntryId) return;
    await journalRepository.updateNote(journalEntryId, note, mood ?? undefined);
    setNoteModalVisible(false);
    setNoteSaved(true);
  }

  function handleDrawYesNo() {
    const allCards = cardRepository.getRandomCards(1);
    const card = allCards[0];
    if (!card) return;
    const isReversed = Math.random() < 0.3;
    setYesNoCard({ card, isReversed });
    setYesNoVisible(true);
  }

  return (
    <View className="flex-1 bg-background">
      <AnimatedBackground />
      <SafeAreaView className="flex-1" edges={['top']}>
        <ScrollView
          contentContainerClassName="flex-grow items-center px-6 py-8"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={FadeInDown.duration(600)} className="items-center w-full">
            <MysticText variant="gold" size="sm" className="mb-1 tracking-widest uppercase">
              {t('home.subtitle')}
            </MysticText>
            <MysticText variant="heading" size="xl" className="text-center mb-4">
              {t('home.title')}
            </MysticText>
            <View className="flex-row flex-wrap items-center justify-center gap-2">
              <MoonPhaseWidget />
              {streak > 0 && (
                <TouchableOpacity
                  onPress={() => router.push('/journal')}
                  accessibilityRole="button"
                  className="flex-row items-center gap-1 mb-3 px-3 py-1.5 rounded-full bg-surface/60 border border-gold/40"
                >
                  <MysticText size="sm">🔥</MysticText>
                  <MysticText variant="gold" size="xs">{t('streak.days', { count: streak })}</MysticText>
                </TouchableOpacity>
              )}
              {birthSign !== null && (
                <TouchableOpacity
                  onPress={() => router.push('/birth')}
                  accessibilityRole="button"
                  className="flex-row items-center gap-1 mb-3 px-3 py-1.5 rounded-full bg-purple/30 border border-purple/60"
                >
                  <MysticText size="sm" style={{ color: colors.text }}>{zodiacSign(birthSign).symbol}</MysticText>
                  <MysticText size="xs" style={{ color: colors.purpleLight }}>{t('astro.home_chip')}</MysticText>
                </TouchableOpacity>
              )}
            </View>
          </Animated.View>

          {dailyCard ? (
            <Animated.View entering={FadeInDown.duration(700).delay(150)} className="items-center">
              <CardDeck
                drawnCard={dailyCard}
                isRevealed={isRevealed}
                onPress={handleCardPress}
              />

              {isRevealed && (
                <>
                  <CardReveal
                    cardNameKey={dailyCard.card.nameKey}
                    isReversed={dailyCard.isReversed}
                  />
                  <View className="mt-8 w-full items-center gap-3">
                    <GoldButton
                      label={t('home.get_interpretation')}
                      onPress={() => handleGetInterpretation()}
                      accessibilityLabel={t('accessibility.get_interpretation')}
                    />
                    <TouchableOpacity
                      onPress={handleDrawYesNo}
                      className="py-2 px-4 rounded-full border border-border"
                    >
                      <MysticText variant="muted" size="sm">{t('home.yesno_button')}</MysticText>
                    </TouchableOpacity>
                  </View>
                </>
              )}

              {!isRevealed && (
                <Animated.View entering={FadeInDown.duration(600).delay(300)} className="mt-6">
                  <MysticText variant="muted" size="sm" style={{ textAlign: 'center' }}>
                    {t('home.tap_to_reveal')}
                  </MysticText>
                </Animated.View>
              )}
            </Animated.View>
          ) : (
            <ActivityIndicator color={colors.gold} size="large" />
          )}

          <Animated.View entering={FadeInDown.duration(700).delay(300)} className="w-full mt-10 gap-3">
            <MysticText variant="gold" size="sm" className="text-center tracking-widest uppercase">
              {t('home.quick_spreads')}
            </MysticText>
            <View className="flex-row gap-3">
              {QUICK_SPREADS.map((spread) => (
                <TouchableOpacity
                  key={spread.type}
                  onPress={() => handleQuickSpread(spread.type)}
                  accessibilityRole="button"
                  className="flex-1 items-center gap-2 rounded-2xl border border-border bg-surface py-4 px-2"
                >
                  <MysticText variant="gold" size="md">{spread.glyph}</MysticText>
                  <MysticText variant="body" size="xs" style={{ textAlign: 'center' }}>
                    {t(spread.labelKey)}
                  </MysticText>
                  {spread.type === 'celtic_cross' && !isPremium && (
                    <MysticText variant="muted" size="xs">{t('spread.premium_badge')}</MysticText>
                  )}
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              onPress={() => router.push('/explore')}
              accessibilityRole="button"
              className="flex-row items-center justify-center gap-2 rounded-2xl border border-gold/60 bg-gold/10 py-4"
            >
              <MysticText variant="gold" size="sm">🔮 {t('catalog.explore_cta')} ›</MysticText>
            </TouchableOpacity>
            {!isPremium && (
              <TouchableOpacity onPress={() => setPaywallVisible(true)} className="items-center py-2">
                <MysticText variant="muted" size="xs" style={{ textAlign: 'center' }}>
                  {t('home.ai_left', { count: remaining, total: FREE_LIMITS.readingsPerDay })}
                </MysticText>
              </TouchableOpacity>
            )}
          </Animated.View>
        </ScrollView>
      </SafeAreaView>

      {dailyCard && aiInterpretation && (
        <View style={{ position: 'absolute', left: -10000, top: 0 }} pointerEvents="none">
          <ShareStoryCard
            ref={storyRef}
            cards={[dailyCard]}
            title={t('home.title')}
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

      {/* AI Interpretation modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCloseModal}
        accessibilityViewIsModal
      >
        <View className="flex-1 bg-background/90 justify-end">
          <View className="bg-surface rounded-t-3xl border-t border-border p-6 max-h-[75%]">
            <MysticText variant="gold" size="lg" className="mb-4 text-center">
              {t('home.interpretation_title')}
            </MysticText>

            {locked ? (
              <LockedReading
                onUnlock={() => {
                  setModalVisible(false);
                  setPaywallVisible(true);
                }}
                onWatchAd={isRewardedAvailable() && rewardsLeft() > 0 ? handleWatchAd : undefined}
                watchingAd={watchingAd}
              />
            ) : isLoadingAI ? (
              <View className="items-center py-12">
                <ActivityIndicator color={colors.gold} size="large" />
                <MysticText variant="muted" size="sm" className="mt-4">
                  {t('home.loading_ai')}
                </MysticText>
              </View>
            ) : error ? (
              <MysticText variant="muted" size="sm" style={{ textAlign: 'center' }}>
                {error}
              </MysticText>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} className="mb-4">
                <MysticText variant="body" size="sm" style={{ lineHeight: 22 }}>
                  {aiInterpretation}
                </MysticText>
              </ScrollView>
            )}

            {!isLoadingAI && !error && aiInterpretation && (
              <View className="gap-2">
                <TouchableOpacity
                  onPress={handleShare}
                  className="flex-row items-center justify-center gap-2 py-2"
                >
                  <MysticText variant="muted" size="xs">{t('home.share_button')}</MysticText>
                </TouchableOpacity>

                <ReportAIButton text={aiInterpretation} />
                <MysticText variant="gold" size="xs" className="text-center">
                  {t('journal.saved')}
                </MysticText>
                {journalEntryId && !noteSaved && (
                  <GoldButton
                    label={t('journal.add_note')}
                    onPress={() => { setModalVisible(false); setNoteModalVisible(true); }}
                  />
                )}
              </View>
            )}

            <View className="mt-3">
              <GoldButton label={t('common.close')} onPress={handleCloseModal} />
            </View>
          </View>
        </View>
      </Modal>

      <NoteModal
        visible={noteModalVisible}
        onClose={() => setNoteModalVisible(false)}
        onSave={handleSaveNote}
      />

      {/* Yes / No modal */}
      <Modal
        visible={yesNoVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setYesNoVisible(false)}
        accessibilityViewIsModal
      >
        <View className="flex-1 bg-background/90 justify-end">
          <View className="bg-surface rounded-t-3xl border-t border-border p-6 gap-4 items-center">
            <MysticText variant="gold" size="lg" className="text-center">
              {t('yesno.title')}
            </MysticText>

            {yesNoCard && (
              <>
                <View className="w-full items-center gap-2">
                  <MysticText variant="muted" size="sm" style={{ textAlign: 'center' }}>
                    {t(yesNoCard.card.nameKey)}
                    {yesNoCard.isReversed ? ` — ${t('card.reversed')}` : ''}
                  </MysticText>
                  <View
                    className="rounded-2xl border-2 items-center justify-center"
                    style={{
                      width: 120,
                      height: 180,
                      borderColor: getYesNo(yesNoCard) ? '#4CAF50' : '#9C27B0',
                      backgroundColor: colors.surface,
                    }}
                  >
                    <MysticText
                      variant="gold"
                      size="xxl"
                      style={{ color: getYesNo(yesNoCard) ? '#4CAF50' : '#9C27B0' }}
                    >
                      {getYesNo(yesNoCard) ? t('yesno.yes') : t('yesno.no')}
                    </MysticText>
                    <MysticText variant="muted" size="xs" className="mt-1" style={{ textAlign: 'center' }}>
                      ✦
                    </MysticText>
                  </View>
                </View>
                <TouchableOpacity onPress={handleDrawYesNo} className="py-2">
                  <MysticText variant="muted" size="sm">{t('yesno.draw')}</MysticText>
                </TouchableOpacity>
              </>
            )}

            <GoldButton label={t('common.close')} onPress={() => setYesNoVisible(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
