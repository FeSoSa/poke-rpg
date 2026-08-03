import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'poke-rpg-trainer-name';

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

// Lazily generated once and persisted — the app has no Trainer/profile
// concept today, so this is the minimal identity needed to advertise/discover
// over expo-nearby-connections.
export async function getOrCreateTrainerName(): Promise<string> {
  const existing = await AsyncStorage.getItem(STORAGE_KEY);
  if (existing) return existing;

  const generated = `Treinador-${randomSuffix()}`;
  await AsyncStorage.setItem(STORAGE_KEY, generated);
  return generated;
}
