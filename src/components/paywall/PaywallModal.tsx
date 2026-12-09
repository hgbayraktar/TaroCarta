import { View, Modal, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Linking, Platform } from 'react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const PRIVACY_POLICY_URL = 'https://tarocarta.com/privacy';
const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

import { MysticText } from '../ui/MysticText';
import { GoldButton } from '../ui/GoldButton';
import { colors } from '../../constants/colors';
import { PLANS } from '../../constants/plans';
import { getPlanPrices, purchasePlan, restorePurchases, type StorePrice } from '../../services/purchaseService';

interface PaywallModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

function formatMoney(amount: number, currencyCode: string, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currencyCode}`;
  }
}

export function PaywallModal({ visible, onClose, onSuccess }: PaywallModalProps) {
  const { t, i18n } = useTranslation();
  const [selectedId, setSelectedId] = useState<string>('annual');
  const [prices, setPrices] = useState<Record<string, StorePrice> | null>(null);

  useEffect(() => {
    if (visible) void getPlanPrices().then(setPrices);
  }, [visible]);

  const monthlyPrice = prices?.[PLANS[0]!.revenueCatId]?.price;
  const pricesMissing = prices !== null && Object.keys(prices).length === 0;
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(false);

  async function handlePurchase() {
    const plan = PLANS.find((p) => p.id === selectedId);
    if (!plan) return;
    setLoading(true);
    try {
      const success = await purchasePlan(plan.revenueCatId);
      if (success) {
        onSuccess?.();
        onClose();
      }
    } catch {
      Alert.alert(t('errors.title'), t('errors.generic'));
    } finally {
      setLoading(false);
    }
  }

  async function handleRestore() {
    setRestoring(true);
    try {
      const restored = await restorePurchases();
      if (restored) {
        onSuccess?.();
        onClose();
      } else {
        Alert.alert('', t('paywall.restore_none'));
      }
    } catch {
      Alert.alert(t('errors.title'), t('errors.generic'));
    } finally {
      setRestoring(false);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      accessibilityViewIsModal
    >
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' }}>
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            borderTopWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 24,
            paddingTop: 28,
            paddingBottom: 40,
          }}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Header */}
            <View style={{ alignItems: 'center', marginBottom: 24 }}>
              <MysticText variant="gold" size="xl" style={{ textAlign: 'center', marginBottom: 8 }}>
                {t('paywall.title')}
              </MysticText>
              <MysticText variant="muted" size="sm" style={{ textAlign: 'center' }}>
                {t('paywall.subtitle')}
              </MysticText>
            </View>

            {/* Features */}
            <View style={{ marginBottom: 24, gap: 8 }}>
              {(t('paywall.features', { returnObjects: true }) as string[]).map((f, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <MysticText variant="gold" size="sm">✦</MysticText>
                  <MysticText variant="body" size="sm">{f}</MysticText>
                </View>
              ))}
            </View>

            {/* Plans */}
            <View style={{ gap: 10, marginBottom: 24 }}>
              {pricesMissing && (
                <MysticText variant="muted" size="xs" style={{ textAlign: 'center' }}>
                  {t('paywall.prices_unavailable')}
                </MysticText>
              )}
              {PLANS.map((plan) => {
                const store = prices?.[plan.revenueCatId];
                const isSelected = selectedId === plan.id;
                const savingPct =
                  store && monthlyPrice && plan.months > 1
                    ? Math.round((1 - store.price / (monthlyPrice * plan.months)) * 100)
                    : 0;
                const badge = plan.highlighted
                  ? t('paywall.best_value')
                  : savingPct > 0
                    ? t('paywall.save', { pct: savingPct })
                    : null;
                return (
                  <TouchableOpacity
                    key={plan.id}
                    onPress={() => setSelectedId(plan.id)}
                    style={{
                      borderWidth: isSelected ? 1.5 : 1,
                      borderColor: isSelected ? colors.gold : colors.border,
                      borderRadius: 14,
                      padding: 16,
                      backgroundColor: isSelected ? colors.surfaceAlt : colors.background,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 10,
                          borderWidth: 2,
                          borderColor: isSelected ? colors.gold : colors.border,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {isSelected && (
                          <View
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 5,
                              backgroundColor: colors.gold,
                            }}
                          />
                        )}
                      </View>
                      <View>
                        <MysticText variant={isSelected ? 'gold' : 'body'} size="sm">
                          {t(plan.labelKey)}
                          {store ? ` · ${store.priceString}` : ''}
                        </MysticText>
                        {store && plan.months > 1 && (
                          <MysticText variant="muted" size="xs">
                            {t('paywall.per_month', {
                              price: formatMoney(store.price / plan.months, store.currencyCode, i18n.language),
                            })}
                          </MysticText>
                        )}
                      </View>
                    </View>
                    {badge && (
                      <View
                        style={{
                          backgroundColor: colors.gold,
                          borderRadius: 6,
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                        }}
                      >
                        <MysticText
                          variant="body"
                          size="xs"
                          style={{ color: colors.background, fontFamily: 'Lato_700Bold' }}
                        >
                          {badge}
                        </MysticText>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16, marginBottom: 12 }}>
              <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
                <MysticText variant="muted" size="xs" style={{ textDecorationLine: 'underline' }}>
                  {t('paywall.privacy_policy')}
                </MysticText>
              </TouchableOpacity>
              <MysticText variant="muted" size="xs">·</MysticText>
              <TouchableOpacity onPress={() => Linking.openURL(TERMS_URL)}>
                <MysticText variant="muted" size="xs" style={{ textDecorationLine: 'underline' }}>
                  {t('paywall.terms_of_use')}
                </MysticText>
              </TouchableOpacity>
            </View>

            <GoldButton
              label={t('paywall.subscribe')}
              onPress={handlePurchase}
              loading={loading}
            />

            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 16 }}>
              <TouchableOpacity onPress={handleRestore} disabled={restoring}>
                <MysticText variant="muted" size="xs">
                  {restoring ? t('paywall.restoring') : t('paywall.restore')}
                </MysticText>
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose}>
                <MysticText variant="muted" size="xs">{t('paywall.not_now')}</MysticText>
              </TouchableOpacity>
            </View>

            <MysticText
              variant="muted"
              size="xs"
              style={{ textAlign: 'center', marginTop: 12, lineHeight: 16 }}
            >
              {t(Platform.OS === 'android' ? 'paywall.terms_android' : 'paywall.terms')}
            </MysticText>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
