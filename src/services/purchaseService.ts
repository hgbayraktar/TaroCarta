import { Platform } from 'react-native';
import * as Application from 'expo-application';
import * as SecureStore from 'expo-secure-store';
import { useSubscriptionStore } from '../store/useSubscriptionStore';
import { getString, setString, STORAGE_KEYS } from './storage';

const ENTITLEMENT_ID = 'premium';

let RC: any = null;

async function getRC() {
  if (RC) return RC;
  try {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore — installed at EAS build time
    const mod = await import('react-native-purchases');
    RC = mod.default;
    return RC;
  } catch {
    return null;
  }
}

export async function initPurchases() {
  const Purchases = await getRC();
  if (!Purchases) return;

  const apiKey =
    Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_RC_IOS_KEY
      : process.env.EXPO_PUBLIC_RC_ANDROID_KEY;

  if (!apiKey) return;

  await Purchases.configure({ apiKey });
}

const KEYCHAIN_INSTALL_ID = 'tarocarta_install_id';

function randomId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Device id the server uses for the free daily quota. It survives reinstalling the app:
 * the iOS Keychain is kept after uninstall, and the Android ID is stable per signing key.
 */
export async function getInstallId(): Promise<string> {
  const cached = getString(STORAGE_KEYS.installId);
  if (cached?.startsWith('dev_')) return cached;

  let deviceId: string | null = null;
  try {
    if (Platform.OS === 'android') {
      deviceId = Application.getAndroidId();
    } else {
      deviceId = await SecureStore.getItemAsync(KEYCHAIN_INSTALL_ID);
      if (!deviceId) {
        deviceId = randomId();
        await SecureStore.setItemAsync(KEYCHAIN_INSTALL_ID, deviceId, {
          keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
        });
      }
    }
  } catch {
    // secure storage unavailable: a local id still limits use until reinstall
  }
  const id = deviceId ? `dev_${deviceId}` : `local_${randomId()}`;
  setString(STORAGE_KEYS.installId, id);
  return id;
}

/** RevenueCat app user id, which the server uses to verify premium status. */
export async function getRevenueCatUserId(): Promise<string | undefined> {
  const Purchases = await getRC();
  if (!Purchases) return undefined;
  try {
    return (await Purchases.getAppUserID()) || undefined;
  } catch {
    return undefined;
  }
}

export async function syncCustomerInfo() {
  const Purchases = await getRC();
  if (!Purchases) return;

  try {
    const info = await Purchases.getCustomerInfo();
    const isActive = !!info.entitlements.active[ENTITLEMENT_ID];
    if (isActive) {
      const entitlement = info.entitlements.active[ENTITLEMENT_ID];
      const planId = baseProductId(entitlement?.productIdentifier ?? '');
      const expiry = entitlement?.expirationDate
        ? new Date(entitlement.expirationDate)
        : new Date(Date.now() + 365 * 24 * 3600 * 1000);
      useSubscriptionStore.getState().setPremium(planId, expiry);
    } else {
      useSubscriptionStore.getState().clearPremium();
    }
  } catch {
    // network error — keep existing state
  }
}

/**
 * Google Play product ids come as "subscriptionId:basePlanId" (e.g. "tarocarta_monthly:monthly");
 * App Store ids have no suffix. Plans are keyed by the bare id.
 */
export function baseProductId(id: string): string {
  return id.split(':')[0] ?? id;
}

export interface StorePrice {
  /** Localized price with currency, as the store charges it. */
  priceString: string;
  price: number;
  currencyCode: string;
}

/** Store prices by product id from the current offering; empty when the store is unreachable. */
export async function getPlanPrices(): Promise<Record<string, StorePrice>> {
  const Purchases = await getRC();
  if (!Purchases) return {};
  try {
    const offerings = await Purchases.getOfferings();
    const prices: Record<string, StorePrice> = {};
    for (const pkg of offerings.current?.availablePackages ?? []) {
      const { identifier, priceString, price, currencyCode } = pkg.product;
      prices[baseProductId(identifier)] = { priceString, price, currencyCode };
    }
    return prices;
  } catch {
    return {};
  }
}

export async function purchasePlan(revenueCatId: string): Promise<boolean> {
  const Purchases = await getRC();
  if (!Purchases) {
    // DEV MODE: simulate purchase
    useSubscriptionStore
      .getState()
      .setPremium(revenueCatId, new Date(Date.now() + 30 * 24 * 3600 * 1000));
    return true;
  }

  try {
    const offerings = await Purchases.getOfferings();
    const pkg = offerings.current?.availablePackages.find(
      (p: any) => baseProductId(p.product.identifier) === revenueCatId
    );
    if (!pkg) return false;

    const { customerInfo } = await Purchases.purchasePackage(pkg);

    // Check entitlement — not activeSubscriptions (ZZPBox lesson: this caused 2.1a rejection)
    const isActive = !!customerInfo.entitlements.active[ENTITLEMENT_ID];
    if (isActive) {
      const entitlement = customerInfo.entitlements.active[ENTITLEMENT_ID];
      const planId = baseProductId(entitlement?.productIdentifier ?? revenueCatId);
      const expiry = entitlement?.expirationDate
        ? new Date(entitlement.expirationDate)
        : new Date(Date.now() + 30 * 24 * 3600 * 1000);
      useSubscriptionStore.getState().setPremium(planId, expiry);
      return true;
    }
    return false;
  } catch (e: any) {
    if (e?.userCancelled) return false;
    throw e;
  }
}

export async function restorePurchases(): Promise<boolean> {
  const Purchases = await getRC();
  if (!Purchases) return false;

  try {
    const info = await Purchases.restorePurchases();
    const isActive = !!info.entitlements.active[ENTITLEMENT_ID];
    if (isActive) {
      const entitlement = info.entitlements.active[ENTITLEMENT_ID];
      const planId = baseProductId(entitlement?.productIdentifier ?? '');
      const expiry = entitlement?.expirationDate
        ? new Date(entitlement.expirationDate)
        : new Date(Date.now() + 365 * 24 * 3600 * 1000);
      useSubscriptionStore.getState().setPremium(planId, expiry);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
