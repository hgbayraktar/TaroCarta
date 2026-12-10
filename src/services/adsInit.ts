let ready: Promise<boolean> | null = null;

/**
 * Asks for EU/UK ad consent (Google UMP) once, then starts the AdMob SDK.
 * Resolves false only when UMP says ads may not be requested yet.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function initAds(mod: any): Promise<boolean> {
  if (!ready) {
    ready = (async () => {
      try {
        const info = await mod.AdsConsent.gatherConsent();
        if (!info.canRequestAds) return false;
      } catch {
        // no consent message configured or offline: Google then serves limited ads
      }
      await mod.default().initialize();
      return true;
    })().catch(() => false);
  }
  return ready;
}
