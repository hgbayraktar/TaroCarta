/**
 * withNwTlsFix.js
 *
 * Expo config plugin that injects nw_tls_create_options() into the iOS
 * AppDelegate BEFORE any URLSessionConfiguration or Purchases.configure()
 * is called.
 *
 * Root cause: Apple bug in Network.framework on iOS 26/27 built with Xcode 26
 * causes URLSessionConfiguration init to crash (EXC_CRASH SIGABRT) when the
 * TLS stack has not been initialised yet. RevenueCat's Purchases.configure()
 * triggers this. Calling nw_tls_create_options() early warm-starts the TLS
 * stack and prevents the crash.
 *
 * References:
 *   - Apple Developer Forums thread 787365 (Quinn "The Eskimo!" / Apple DTS)
 *   - RevenueCat iOS 26 crash workaround docs
 */

const { withAppDelegate } = require('@expo/config-plugins');

const withNwTlsFix = (config) => {
  return withAppDelegate(config, (config) => {
    const contents = config.modResults.contents;

    // ── 1. Add #import <Network/Network.h> after the last existing #import ──
    const importLine = '#import <Network/Network.h>';

    if (!contents.includes(importLine)) {
      // Insert after the last #import line
      const lastImportIdx = contents.lastIndexOf('#import ');
      if (lastImportIdx !== -1) {
        const endOfLine = contents.indexOf('\n', lastImportIdx);
        config.modResults.contents =
          contents.slice(0, endOfLine + 1) +
          importLine + '\n' +
          contents.slice(endOfLine + 1);
      } else {
        // Fallback: prepend at the top
        config.modResults.contents = importLine + '\n' + contents;
      }
    }

    // Work with the (possibly updated) contents for the next injection
    const updated = config.modResults.contents;

    // ── 2. Inject nw_tls_create_options() at the start of didFinishLaunching ──
    const callLine = '  nw_tls_create_options();';

    if (!updated.includes('nw_tls_create_options()')) {
      // Match the opening of application:didFinishLaunchingWithOptions:
      const marker =
        'application:(UIApplication *)application didFinishLaunchingWithOptions:';

      const markerIdx = updated.indexOf(marker);
      if (markerIdx !== -1) {
        // Find the opening brace { of the method body
        const braceIdx = updated.indexOf('{', markerIdx);
        if (braceIdx !== -1) {
          config.modResults.contents =
            updated.slice(0, braceIdx + 1) +
            '\n' + callLine +
            updated.slice(braceIdx + 1);
        }
      }
    }

    return config;
  });
};

module.exports = withNwTlsFix;
