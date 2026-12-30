import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Alert, View } from 'react-native';

import { Btn, Txt } from '@/components/ui';
import { syncReminders } from '@/lib/reminders';
import { StoreProvider, useStore } from '@/lib/store';
import { useDark, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <StoreProvider renderFailed={(actions) => <LoadFailed {...actions} />}>
      <Navigation />
    </StoreProvider>
  );
}

function LoadFailed({ t, retry, startOver }: { t: ReturnType<typeof useStore>['t']; retry: () => void; startOver: () => void }) {
  const theme = useTheme();
  useEffect(() => SplashScreen.hide(), []);
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: theme.bg }}>
      <Txt kind="heading">{t.loadFailed}</Txt>
      <Btn kind="main" label={t.retry} onPress={retry} />
      <Btn
        kind="danger"
        label={t.startOver}
        onPress={() =>
          Alert.alert(t.eraseAsk, t.cannotUndo, [
            { text: t.cancel, style: 'cancel' },
            { text: t.startOver, style: 'destructive', onPress: startOver },
          ])
        }
      />
    </View>
  );
}

function Navigation() {
  const theme = useTheme();
  const { state, t } = useStore();
  const base = useDark() ? DarkTheme : DefaultTheme;

  useEffect(() => SplashScreen.hide(), []);
  useEffect(() => {
    const timer = setTimeout(() => syncReminders(state), 800);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <ThemeProvider
      value={{
        ...base,
        colors: { ...base.colors, primary: theme.accent, background: theme.bg, card: theme.bg, text: theme.ink, border: theme.line },
      }}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShadowVisible: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="deal" options={{ title: '' }} />
        <Stack.Screen name="deal-form" options={{ title: t.editDeal }} />
        <Stack.Screen name="compare" options={{ title: t.compare }} />
        <Stack.Screen name="track" options={{ title: t.trackTitle }} />
        <Stack.Screen name="payment" options={{ title: '' }} />
        <Stack.Screen name="cap-form" options={{ title: t.capTitle }} />
      </Stack>
    </ThemeProvider>
  );
}
