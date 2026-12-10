import { Platform } from 'react-native';
import { initAds } from './adsInit';

/**
 * "Watch an ad for one more reading". The install id is passed to AdMob server-side verification,
 * so Google tells our server the ad was really watched; the server then grants the bonus.
 */
const LOAD_TIMEOUT_MS = 10000;

function rewardedUnitId(testId: string): string | undefined {
  if (__DEV__) return testId;
  return Platform.OS === 'android'
    ? process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID
    : process.env.EXPO_PUBLIC_ADMOB_IOS_REWARDED_ID;
}

/** Whether a rewarded ad unit is configured for this platform. */
export function isRewardedAvailable(): boolean {
  return __DEV__ || !!rewardedUnitId('');
}

/** Shows a rewarded ad. Resolves true only if the user earned the reward. Never throws. */
export async function showRewardedAd(installId: string): Promise<boolean> {
  try {
    // @ts-ignore installed at EAS build time
    const mod = await import('react-native-google-mobile-ads');
    const unitId = rewardedUnitId(mod.TestIds.REWARDED);
    if (!unitId) return false;

    if (!(await initAds(mod))) return false;
    const ad = mod.RewardedAd.createForAdRequest(unitId, {
      serverSideVerificationOptions: { userId: installId },
    });

    return await new Promise<boolean>((resolve) => {
      const unsubscribers: (() => void)[] = [];
      let earned = false;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        unsubscribers.forEach((off) => off());
        resolve(earned);
      };
      const timer = setTimeout(finish, LOAD_TIMEOUT_MS);

      unsubscribers.push(
        ad.addAdEventListener(mod.RewardedAdEventType.LOADED, () => {
          clearTimeout(timer);
          ad.show().catch(finish);
        }),
        ad.addAdEventListener(mod.RewardedAdEventType.EARNED_REWARD, () => {
          earned = true;
        }),
        ad.addAdEventListener(mod.AdEventType.CLOSED, finish),
        ad.addAdEventListener(mod.AdEventType.ERROR, finish)
      );
      ad.load();
    });
  } catch {
    return false;
  }
}
