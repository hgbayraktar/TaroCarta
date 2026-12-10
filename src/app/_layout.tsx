import '../../global.css';
import * as Sentry from '@sentry/react-native';
import { Stack } from 'expo-router';
import { useFonts, Cinzel_400Regular, Cinzel_700Bold } from '@expo-google-fonts/cinzel';
import { Lato_400Regular, Lato_700Bold } from '@expo-google-fonts/lato';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import i18n from '../i18n';
import { initPurchases, syncCustomerInfo } from '@services/purchaseService';
import { isReminderEnabled, scheduleDailyReminder } from '@services/notificationService';
import { useSettingsStore } from '@store/useSettingsStore';
import { colors } from '@constants/colors';
import { ScreenErrorBoundary } from '@components/ui/ScreenErrorBoundary';

export { ScreenErrorBoundary as ErrorBoundary };

Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  enabled: !__DEV__,
  tracesSampleRate: 0.2,
  environment: __DEV__ ? 'development' : 'production',
});

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayout() {
  const onboardingComplete = useSettingsStore((s) => s.onboardingComplete);
  const [fontsLoaded] = useFonts({
    Cinzel_400Regular,
    Cinzel_700Bold,
    Lato_400Regular,
    Lato_700Bold,
  });

  useEffect(() => {
    import('expo-notifications').then(({ setNotificationHandler }) => {
      setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
    });
  }, []);

  useEffect(() => {
    if (!fontsLoaded) return;
    SplashScreen.hideAsync();
    initPurchases().then(() => syncCustomerInfo());
    isReminderEnabled().then((enabled) => {
      if (enabled) {
        scheduleDailyReminder(i18n.t('notification.daily_title'), i18n.t('notification.daily_body'));
      }
    });
  }, [fontsLoaded]);

  useEffect(() => {
    if (!fontsLoaded || !onboardingComplete || Platform.OS !== 'ios') return;
    import('expo-tracking-transparency').then(({ requestTrackingPermissionsAsync }) => {
      requestTrackingPermissionsAsync();
    });
  }, [fontsLoaded, onboardingComplete]);

  if (!fontsLoaded) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={onboardingComplete}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="journal/[id]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="birth" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="moon" options={{ animation: 'fade_from_bottom' }} />
          <Stack.Screen name="explore" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="rune" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="pendulum" options={{ animation: 'slide_from_right' }} />
        </Stack.Protected>
        <Stack.Protected guard={!onboardingComplete}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
      </Stack>
    </QueryClientProvider>
  );
}

export default Sentry.wrap(RootLayout);
