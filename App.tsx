import 'react-native-get-random-values';
import React, { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { setStatusBarHidden } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as SystemUI from 'expo-system-ui';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { prewarmTypeChart } from './src/api/pokeClient';
import { Colors } from './src/theme/theme';

async function enterImmersiveMode() {
  setStatusBarHidden(true, 'fade');
  if (Platform.OS === 'android') {
    await NavigationBar.setVisibilityAsync('hidden');
    await NavigationBar.setBehaviorAsync('overlay-swipe');
  }
}

export default function App() {
  useEffect(() => {
    prewarmTypeChart();

    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    SystemUI.setBackgroundColorAsync(Colors.bg);
    enterImmersiveMode();

    // Android resets system UI visibility when the app returns to the
    // foreground, so it needs to be reasserted after a short delay.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setTimeout(enterImmersiveMode, 300);
      }
    });

    return () => subscription.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <RootNavigator />
    </SafeAreaProvider>
  );
}
