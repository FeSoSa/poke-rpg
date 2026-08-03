import React from 'react';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainLayout } from './MainLayout';
import { PokemonDetailScreen } from '../screens/PokemonDetailScreen';
import { AddPokemonScreen } from '../screens/AddPokemonScreen';
import { AddPokemonListScreen } from '../screens/AddPokemonListScreen';
import { AddPokemonConfirmScreen } from '../screens/AddPokemonConfirmScreen';
import { CalcTypeSelectScreen } from '../screens/CalcTypeSelectScreen';
import { BattleInviteScreen } from '../screens/BattleInviteScreen';
import { Colors } from '../theme/theme';
import { Strings } from '../i18n/strings';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Colors.bg,
    card: Colors.surface,
    border: Colors.border,
    text: Colors.text,
    primary: Colors.accent,
  },
};

export function RootNavigator() {
  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          statusBarHidden: true,
          contentStyle: { backgroundColor: Colors.bg },
          headerStyle: { backgroundColor: Colors.surface },
          headerTintColor: Colors.text,
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="MainTabs" component={MainLayout} options={{ headerShown: false }} />
        <Stack.Screen name="PokemonDetail" component={PokemonDetailScreen} options={{ title: Strings.nav.pokemonTitle }} />
        <Stack.Screen
          name="AddPokemon"
          component={AddPokemonScreen}
          options={{ title: Strings.nav.addPokemonTitle }}
        />
        <Stack.Screen
          name="AddPokemonList"
          component={AddPokemonListScreen}
          options={{ title: Strings.nav.addPokemonListTitle }}
        />
        <Stack.Screen
          name="AddPokemonConfirm"
          component={AddPokemonConfirmScreen}
          options={{ title: Strings.nav.addPokemonConfirmTitle, presentation: 'modal' }}
        />
        <Stack.Screen
          name="CalcTypeSelect"
          component={CalcTypeSelectScreen}
          options={{ title: Strings.nav.calcTypeSelectTitle, presentation: 'modal' }}
        />
        <Stack.Screen
          name="BattleInvite"
          component={BattleInviteScreen}
          options={{ title: Strings.nav.battleInviteTitle, presentation: 'modal' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
