import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { openPhoneSettings, startReminders } from '@/features/reminders/state/reminders';
import { useReminderTaps } from '@/features/reminders/state/useReminderTaps';
import { start, useStart } from '@/features/start/state/start';
import { startClock } from '@/services/clock';
import { colors, fonts, Screen, StateView } from '@/ui';

/** Puts the dashboard below a page that a link opens directly, so that there is always a way back. */
export const unstable_settings = { anchor: '(tabs)' };

void SplashScreen.preventAutoHideAsync();

interface ProblemProps {
  title?: string;
  message: string;
  onRetry: () => void;
  retryLabel?: string;
}

/** Takes the place of all pages when none of them can be shown. */
function Problem(props: ProblemProps) {
  useEffect(() => {
    SplashScreen.hide();
  }, []);

  return (
    <>
      <StatusBar style="dark" />
      <Screen hasHeader={false}>
        <StateView kind="error" {...props} />
      </Screen>
    </>
  );
}

/** Catches render errors from any route, so a crash shows a retry screen instead of closing the app. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <Problem
      message={__DEV__ ? error.message : 'Please try again. If it keeps happening, restart the app.'}
      onRetry={() => void retry()}
    />
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [fonts.regular]: Inter_400Regular,
    [fonts.medium]: Inter_500Medium,
    [fonts.semiBold]: Inter_600SemiBold,
    [fonts.bold]: Inter_700Bold,
  });
  // A font failure must not lock people out: Android falls back to its system font.
  const hasFonts = fontsLoaded || fontError !== null;
  const { state } = useStart();
  const isReady = state === 'ready';

  useEffect(startClock, []);
  useEffect(start, []);
  useEffect(() => (isReady ? startReminders() : undefined), [isReady]);
  useReminderTaps(isReady);

  // The splash screen stays until the first page is there, so nothing flashes by.
  const hasPage = hasFonts && isReady;
  useEffect(() => {
    if (hasPage) SplashScreen.hide();
  }, [hasPage]);

  if (state === 'failed') {
    return (
      <Problem
        title="Your events could not be opened"
        message="Try again. If it keeps happening, restart the phone and check that it has free storage."
        onRetry={start}
      />
    );
  }
  if (state === 'damaged') {
    return (
      <Problem
        title="The storage of the app is damaged"
        message="Your events in it cannot be read any more. In the settings of the phone for this app, choose Storage and clear it. Then open the app again and restore your last backup."
        onRetry={() => void openPhoneSettings()}
        retryLabel="Open phone settings"
      />
    );
  }
  return hasPage ? <Pages /> : null;
}

function Pages() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: colors.onPrimary,
          headerTitleStyle: { fontFamily: fonts.semiBold },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Singular, because two quick taps would open a page twice. Below a saved form, the other one would wait with
            the old values. */}
        <Stack.Screen dangerouslySingular name="events/index" options={{ title: 'Events' }} />
        <Stack.Screen dangerouslySingular name="events/new" options={{ title: 'New event' }} />
        <Stack.Screen dangerouslySingular name="events/[id]/index" options={{ title: 'Event' }} />
        <Stack.Screen dangerouslySingular name="events/[id]/edit" options={{ title: 'Edit event' }} />
        <Stack.Screen dangerouslySingular name="events/[id]/message" options={{ title: 'WhatsApp message' }} />
        <Stack.Screen dangerouslySingular name="company" options={{ title: 'Company and reminders' }} />
        <Stack.Screen dangerouslySingular name="backup" options={{ title: 'Backup' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Page not found' }} />
      </Stack>
    </>
  );
}
