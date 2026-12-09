/**
 * Expo config plugin that calls nw_tls_create_options() at the start of
 * application:didFinishLaunchingWithOptions:, before RevenueCat or any
 * URLSession is configured.
 *
 * Why: Network.framework bug on iOS 26/27 (Xcode 26 builds) can abort when the
 * TLS stack is first initialised lazily. Warming it early avoids the crash.
 * Ref: Apple Developer Forums thread 787365.
 *
 * Handles both Swift (Expo SDK 53+ template) and Objective-C AppDelegates.
 */
const { withAppDelegate } = require('@expo/config-plugins');

function insertAfterLastImport(contents, importRegex, importLine) {
  const matches = [...contents.matchAll(importRegex)];
  if (matches.length === 0) return importLine + '\n' + contents;
  const last = matches[matches.length - 1];
  const end = last.index + last[0].length;
  return contents.slice(0, end) + '\n' + importLine + contents.slice(end);
}

function injectAtMethodStart(contents, markerRegex, callLine) {
  const match = markerRegex.exec(contents);
  if (!match) {
    throw new Error('[withNwTlsFix] didFinishLaunchingWithOptions not found in AppDelegate');
  }
  const braceIdx = contents.indexOf('{', match.index);
  return contents.slice(0, braceIdx + 1) + '\n    ' + callLine + contents.slice(braceIdx + 1);
}

const withNwTlsFix = (config) =>
  withAppDelegate(config, (config) => {
    let contents = config.modResults.contents;
    if (contents.includes('nw_tls_create_options()')) return config;

    if (config.modResults.language === 'swift') {
      contents = insertAfterLastImport(contents, /^import [^\n]+$/gm, 'import Network');
      contents = injectAtMethodStart(
        contents,
        /func application\(\s*_ application: UIApplication,\s*didFinishLaunchingWithOptions/,
        '_ = nw_tls_create_options()'
      );
    } else {
      contents = insertAfterLastImport(contents, /^#import [^\n]+$/gm, '#import <Network/Network.h>');
      contents = injectAtMethodStart(
        contents,
        /application:\(UIApplication \*\)application didFinishLaunchingWithOptions:/,
        'nw_tls_create_options();'
      );
    }

    config.modResults.contents = contents;
    return config;
  });

module.exports = withNwTlsFix;
module.exports._test = { insertAfterLastImport, injectAtMethodStart };
