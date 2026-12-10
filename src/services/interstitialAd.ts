/**
 * Full-screen ad shown to free users right before an AI interpretation.
 * Never blocks the reading: on any failure, timeout or missing ad unit it resolves and the
 * reading continues.
 */
import { Platform } from 'react-native';
import { initAds } from './adsInit';

const LOAD_TIMEOUT_MS = 8000;

export async function showInterstitialBeforeReading(): Promise<void> {
  try {
    // @ts-ignore installed at EAS build time
    const mod = await import('react-native-google-mobile-ads');
    const unitId = __DEV__
      ? mod.TestIds.INTERSTITIAL
      : Platform.OS === 'android'
        ? process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID
        : process.env.EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL_ID;
    if (!unitId) return;

    if (!(await initAds(mod))) return;
    const ad = mod.InterstitialAd.createForAdRequest(unitId);

    await new Promise<void>((resolve) => {
      const unsubscribers: (() => void)[] = [];
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        unsubscribers.forEach((off) => off());
        resolve();
      };
      const timer = setTimeout(finish, LOAD_TIMEOUT_MS);

      unsubscribers.push(
        ad.addAdEventListener(mod.AdEventType.LOADED, () => {
          clearTimeout(timer);
          ad.show().catch(finish);
        }),
        ad.addAdEventListener(mod.AdEventType.CLOSED, finish),
        ad.addAdEventListener(mod.AdEventType.ERROR, finish)
      );
      ad.load();
    });
  } catch {
    // ads unavailable: continue to the reading
  }
}
