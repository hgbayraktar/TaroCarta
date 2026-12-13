import { View, ScrollView, TouchableOpacity, Linking, Alert, TextInput, Switch, Platform } from 'react-native';
import type { ReactNode } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AnimatedBackground } from '@components/ui/AnimatedBackground';
import { MysticText } from '@components/ui/MysticText';
import { GoldButton } from '@components/ui/GoldButton';
import { PaywallModal } from '@components/paywall/PaywallModal';
import { AdBanner } from '@components/ui/AdBanner';

import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';

import { useSubscriptionStore } from '@store/useSubscriptionStore';
import { useReadingStore } from '@store/useReadingStore';
import { restorePurchases } from '@services/purchaseService';
import { scheduleDailyReminder, cancelDailyReminder, isReminderEnabled } from '@services/notificationService';
import { PLANS, FREE_LIMITS } from '@constants/plans';
import { colors } from '@constants/colors';
import { getBirthCardKey } from '../../utils/numerology';
import { parseBirthDate, sunSignIndex, zodiacSign } from '../../utils/astrology';
import { router } from 'expo-router';
import { CARD_BACK_IDS, CardBackArt } from '@components/cards/CardBackArt';
import { useSettingsStore } from '@store/useSettingsStore';
import { LANGUAGE_OPTIONS, changeAppLanguage, type SupportedLanguage } from '../../i18n';

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
const MANAGE_SUB_URL =
  Platform.OS === 'android'
    ? 'https://play.google.com/store/account/subscriptions'
    : 'itms-apps://apps.apple.com/account/subscriptions';
const ABOUT_URL = 'https://tarocarta.com';
const PRIVACY_URL = 'https://tarocarta.com/privacy';
const TERMS_URL = 'https://tarocarta.com/terms';
const SUPPORT_URL = 'mailto:support@tarocarta.com';

function Row({ label, onPress, right }: { label: string; onPress?: () => void; right?: ReactNode }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress && !right}
      activeOpacity={onPress ? 0.7 : 1}
      className="flex-row items-center justify-between py-4 border-b border-border"
    >
      <MysticText variant="body" size="sm">{label}</MysticText>
      {right ?? (onPress ? <MysticText variant="muted" size="sm">›</MysticText> : null)}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const { isPremium, activePlanId, expiresAt } = useSubscriptionStore();
  const readingsToday = useReadingStore((s) => s.readingsToday);
  const remaining = Math.max(0, FREE_LIMITS.readingsPerDay - readingsToday);
  const [paywallVisible, setPaywallVisible] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const storedBirth = useSettingsStore((s) => s.birthDate);
  const setBirthDate = useSettingsStore((s) => s.setBirthDate);
  const savedBirth = parseBirthDate(storedBirth);
  const [birthDay, setBirthDay] = useState(savedBirth ? String(savedBirth.getDate()) : '');
  const [birthMonth, setBirthMonth] = useState(savedBirth ? String(savedBirth.getMonth() + 1) : '');
  const [birthYear, setBirthYear] = useState(savedBirth ? String(savedBirth.getFullYear()) : '');
  const [birthError, setBirthError] = useState(false);

  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderLoading, setReminderLoading] = useState(false);

  const cardBack = useSettingsStore((s) => s.cardBack);
  const setCardBack = useSettingsStore((s) => s.setCardBack);
  const activePlan = PLANS.find((p) => p.revenueCatId === activePlanId);

  useEffect(() => {
    isReminderEnabled().then(setReminderEnabled);
  }, []);

  function handleComputeBirthCard() {
    const iso = `${birthYear.padStart(4, '0')}-${birthMonth.padStart(2, '0')}-${birthDay.padStart(2, '0')}`;
    const date = parseBirthDate(iso);
    if (!date || date.getFullYear() < 1900 || date > new Date()) {
      setBirthError(true);
      return;
    }
    setBirthError(false);
    setBirthDate(iso);
    router.push('/birth');
  }

  async function handleLanguageChange(code: SupportedLanguage) {
    if (code === i18n.language) return;
    await Haptics.selectionAsync();
    await changeAppLanguage(code);
    if (reminderEnabled) {
      await scheduleDailyReminder(t('notification.daily_title'), t('notification.daily_body'));
    }
  }

  async function handleRestore() {
    setRestoring(true);
    const success = await restorePurchases();
    setRestoring(false);
    Alert.alert('', success ? t('paywall.restore_success') : t('paywall.restore_none'));
  }

  async function handleReminderToggle(value: boolean) {
    setReminderLoading(true);
    if (value) {
      const ok = await scheduleDailyReminder(
        t('notification.daily_title'),
        t('notification.daily_body')
      );
      setReminderEnabled(ok);
      if (!ok) Alert.alert('', t('notification.permission_denied'));
    } else {
      await cancelDailyReminder();
      setReminderEnabled(false);
    }
    setReminderLoading(false);
  }

  const inputStyle = {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    color: colors.text,
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    textAlign: 'center' as const,
  };

  return (
    <View className="flex-1 bg-background">
      <AnimatedBackground />
      <PaywallModal
        visible={paywallVisible}
        onClose={() => setPaywallVisible(false)}
        onSuccess={() => setPaywallVisible(false)}
      />
      <SafeAreaView className="flex-1" edges={['top']}>
        <ScrollView
          contentContainerClassName="flex-grow px-6 py-8"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={FadeInDown.duration(600)} className="items-center mb-8">
            <MysticText variant="gold" size="sm" className="mb-1 tracking-widest uppercase">
              {t('tabs.settings')}
            </MysticText>
          </Animated.View>

          {/* Subscription status */}
          <Animated.View
            entering={FadeInDown.duration(700).delay(100)}
            className="bg-surface border border-border rounded-2xl p-5 mb-6 items-center gap-3"
          >
            {isPremium ? (
              <>
                <MysticText variant="gold" size="lg" className="text-center">
                  {t('profile.premium_active')}
                </MysticText>
                {activePlan && (
                  <MysticText variant="muted" size="sm" className="text-center">
                    {t(activePlan.labelKey)}
                  </MysticText>
                )}
                {expiresAt && (
                  <MysticText variant="muted" size="xs" className="text-center">
                    {t('profile.renews')} {expiresAt.toLocaleDateString()}
                  </MysticText>
                )}
              </>
            ) : (
              <>
                <MysticText variant="body" size="md" className="text-center">
                  {t('profile.free_plan')}
                </MysticText>
                <MysticText variant="muted" size="sm" className="text-center">
                  {t('profile.free_description')}
                </MysticText>
                <MysticText variant="gold" size="xs" className="text-center">
                  {t('home.ai_left', { count: remaining, total: FREE_LIMITS.readingsPerDay })}
                </MysticText>
                <GoldButton
                  label={t('settings.upgrade')}
                  onPress={() => setPaywallVisible(true)}
                />
              </>
            )}
          </Animated.View>

          {/* Language */}
          <Animated.View
            entering={FadeInDown.duration(700).delay(125)}
            className="bg-surface border border-border rounded-2xl p-5 mb-6 gap-3"
          >
            <MysticText variant="gold" size="md" className="text-center">
              {t('settings.language')}
            </MysticText>
            <View className="flex-row flex-wrap gap-2 justify-center">
              {LANGUAGE_OPTIONS.map((option) => {
                const selected = i18n.language === option.code;
                return (
                  <TouchableOpacity
                    key={option.code}
                    onPress={() => handleLanguageChange(option.code)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    className={`flex-row items-center gap-2 rounded-full border px-4 py-2 ${
                      selected ? 'border-gold bg-gold/10' : 'border-border'
                    }`}
                  >
                    <MysticText size="sm">{option.flag}</MysticText>
                    <MysticText variant={selected ? 'gold' : 'muted'} size="xs">
                      {option.label}
                    </MysticText>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>

          {/* Card back */}
          <Animated.View
            entering={FadeInDown.duration(700).delay(140)}
            className="bg-surface border border-border rounded-2xl p-5 mb-6 gap-3"
          >
            <MysticText variant="gold" size="md" className="text-center">
              {t('settings.card_back')}
            </MysticText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 4 }}>
              {CARD_BACK_IDS.map((id) => {
                const selected = cardBack === id;
                return (
                  <TouchableOpacity
                    key={id}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setCardBack(id);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={t(`card_backs.${id}`)}
                    className="items-center gap-2"
                  >
                    <View
                      style={{
                        width: 64,
                        height: 109,
                        borderRadius: 8,
                        overflow: 'hidden',
                        borderWidth: selected ? 2 : 1,
                        borderColor: selected ? colors.gold : colors.border,
                      }}
                    >
                      <CardBackArt design={id} />
                    </View>
                    <MysticText variant={selected ? 'gold' : 'muted'} size="xs">
                      {t(`card_backs.${id}`)}
                    </MysticText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Animated.View>

          {/* Birth card */}
          <Animated.View
            entering={FadeInDown.duration(700).delay(150)}
            className="bg-surface border border-border rounded-2xl p-5 mb-6 gap-4"
          >
            <MysticText variant="gold" size="md" className="text-center">
              {t('astro.title')}
            </MysticText>
            <MysticText variant="muted" size="xs" className="text-center">
              {t('astro.subtitle')}
            </MysticText>

            <View className="flex-row gap-2 justify-center">
              <View style={{ flex: 1 }}>
                <MysticText variant="muted" size="xs" className="text-center mb-1">{t('birth.day')}</MysticText>
                <TextInput
                  value={birthDay}
                  onChangeText={setBirthDay}
                  keyboardType="number-pad"
                  maxLength={2}
                  placeholder="DD"
                  placeholderTextColor={colors.textMuted}
                  style={inputStyle}
                />
              </View>
              <View style={{ flex: 1 }}>
                <MysticText variant="muted" size="xs" className="text-center mb-1">{t('birth.month')}</MysticText>
                <TextInput
                  value={birthMonth}
                  onChangeText={setBirthMonth}
                  keyboardType="number-pad"
                  maxLength={2}
                  placeholder="MM"
                  placeholderTextColor={colors.textMuted}
                  style={inputStyle}
                />
              </View>
              <View style={{ flex: 2 }}>
                <MysticText variant="muted" size="xs" className="text-center mb-1">{t('birth.year')}</MysticText>
                <TextInput
                  value={birthYear}
                  onChangeText={setBirthYear}
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder="YYYY"
                  placeholderTextColor={colors.textMuted}
                  style={inputStyle}
                />
              </View>
            </View>

            {birthError && (
              <MysticText size="xs" className="text-center" style={{ color: '#F87171' }}>
                {t('astro.invalid_date')}
              </MysticText>
            )}
            <GoldButton label={t('astro.save')} onPress={handleComputeBirthCard} />

            {savedBirth && (
              <TouchableOpacity
                onPress={() => router.push('/birth')}
                activeOpacity={0.8}
                className="flex-row items-center gap-3 p-3 rounded-2xl bg-surfaceAlt border border-gold/40"
              >
                <MysticText style={{ fontSize: 30 }}>{zodiacSign(sunSignIndex(savedBirth)).symbol}</MysticText>
                <View className="flex-1">
                  <MysticText variant="gold" size="sm">
                    {t(`astro.signs.${zodiacSign(sunSignIndex(savedBirth)).key}`)} · {t(getBirthCardKey(savedBirth))}
                  </MysticText>
                  <MysticText variant="muted" size="xs">{t('astro.profile_cta')}</MysticText>
                </View>
                <MysticText variant="gold" size="md">›</MysticText>
              </TouchableOpacity>
            )}
          </Animated.View>

          {/* Actions */}
          <Animated.View
            entering={FadeInDown.duration(700).delay(200)}
            className="bg-surface border border-border rounded-2xl px-5 mb-6"
          >
            {isPremium && (
              <Row
                label={t('profile.manage_subscription')}
                onPress={() => Linking.openURL(MANAGE_SUB_URL)}
              />
            )}
            <Row
              label={restoring ? t('paywall.restoring') : t('paywall.restore')}
              onPress={handleRestore}
            />
            <Row
              label={t('notification.reminder')}
              right={
                <Switch
                  value={reminderEnabled}
                  onValueChange={handleReminderToggle}
                  disabled={reminderLoading}
                  trackColor={{ false: colors.border, true: colors.gold + '80' }}
                  thumbColor={reminderEnabled ? colors.gold : colors.textMuted}
                />
              }
            />
          </Animated.View>

          {/* App info */}
          <Animated.View
            entering={FadeInDown.duration(700).delay(300)}
            className="bg-surface border border-border rounded-2xl px-5"
          >
            <Row label={t('settings.about')} onPress={() => Linking.openURL(ABOUT_URL)} />
            <Row label={t('paywall.privacy_policy')} onPress={() => Linking.openURL(PRIVACY_URL)} />
            <Row label={t('paywall.terms_of_use')} onPress={() => Linking.openURL(TERMS_URL)} />
            <Row label={t('settings.support')} onPress={() => Linking.openURL(SUPPORT_URL)} />
            <Row label={`${t('profile.version')} ${APP_VERSION}`} />
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
      <AdBanner />
    </View>
  );
}
