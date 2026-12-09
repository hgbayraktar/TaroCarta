import { Alert } from 'react-native';

// In release builds RN turns any fatal JS error into a native abort (SIGABRT in
// ObjCTurboModule::performVoidMethodInvocation). Show the error instead so the app survives
// and the real cause is visible on TestFlight.
type Handler = (error: unknown, isFatal?: boolean) => void;
const errorUtils = (global as unknown as {
  ErrorUtils?: { getGlobalHandler: () => Handler; setGlobalHandler: (h: Handler) => void };
}).ErrorUtils;

if (errorUtils && !__DEV__) {
  let shown = false;
  errorUtils.setGlobalHandler((error) => {
    console.error(error);
    if (shown) return;
    shown = true;
    const message = error instanceof Error ? `${error.message}\n\n${error.stack ?? ''}` : String(error);
    setTimeout(() => Alert.alert('Unexpected error', message.slice(0, 1500)), 0);
  });
}
