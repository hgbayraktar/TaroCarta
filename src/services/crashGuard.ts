// In release builds RN turns any fatal JS error into a native abort (SIGABRT in
// ObjCTurboModule::performVoidMethodInvocation). This handler keeps the app alive instead.
// Sentry.init (in _layout) wraps this handler, so every error is still reported to Sentry;
// users never see raw error text.
type Handler = (error: unknown, isFatal?: boolean) => void;
const errorUtils = (global as unknown as {
  ErrorUtils?: { getGlobalHandler: () => Handler; setGlobalHandler: (h: Handler) => void };
}).ErrorUtils;

if (errorUtils && !__DEV__) {
  errorUtils.setGlobalHandler((error) => {
    console.error(error);
  });
}
