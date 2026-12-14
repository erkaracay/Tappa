import { Barlow_500Medium, Barlow_600SemiBold, Barlow_700Bold } from '@expo-google-fonts/barlow';
import { BigShouldersDisplay_700Bold, BigShouldersDisplay_900Black } from '@expo-google-fonts/big-shoulders-display';
import { Mali_600SemiBold } from '@expo-google-fonts/mali';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TripProvider } from '@/data/trip';
import { palette } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    BigShouldersDisplay_900Black,
    BigShouldersDisplay_700Bold,
    Barlow_500Medium,
    Barlow_600SemiBold,
    Barlow_700Bold,
    Mali_600SemiBold,
  });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <TripProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.ground } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="kim" options={{ gestureEnabled: false }} />
            <Stack.Screen name="gun/[id]" />
            <Stack.Screen name="harita" />
            <Stack.Screen name="yerler" />
            <Stack.Screen name="yer/[id]" options={{ presentation: 'modal' }} />
            <Stack.Screen name="gezi" />
            <Stack.Screen name="geziler" />
            <Stack.Screen name="gezi-yeni" />
            <Stack.Screen name="katil" />
            <Stack.Screen name="cuzdan" />
            <Stack.Screen name="bilet/[id]" />
            <Stack.Screen name="bilet-duzenle/[id]" options={{ presentation: 'modal' }} />
          </Stack>
        </TripProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
