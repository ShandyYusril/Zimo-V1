import { Audio, InterruptionModeAndroid } from 'expo-av';

const backsound = require('../../assets/sounds/backsound.mp3');
const klik = require('../../assets/sounds/klik.wav');

let musik: Audio.Sound | null = null;
let efek: Audio.Sound | null = null;
let musikAktif = false;
let modeSiap = false;

const siapkanMode = async (): Promise<void> => {
  if (modeSiap) return;
  modeSiap = true;
  try {
    // Tanpa rebut audio focus, supaya suara klik tidak mematikan backsound
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
      shouldDuckAndroid: false,
      playThroughEarpieceAndroid: false,
      staysActiveInBackground: false,
    });
  } catch {}
};

export const mulaiMusik = async (): Promise<void> => {
  if (musikAktif) return;
  musikAktif = true;
  try {
    await siapkanMode();
    const { sound } = await Audio.Sound.createAsync(backsound, { isLooping: true, volume: 0.4 });
    musik = sound;
    await sound.playAsync();
  } catch {
    musikAktif = false;
  }
};

export const jedaMusik = async (): Promise<void> => {
  if (!musikAktif || !musik) return;
  try {
    await musik.pauseAsync();
  } catch {}
};

export const lanjutMusik = async (): Promise<void> => {
  if (!musikAktif || !musik) return;
  try {
    await musik.playAsync();
  } catch {}
};

const putarKlik = async (volume: number): Promise<void> => {
  try {
    await siapkanMode();
    if (!efek) {
      const { sound } = await Audio.Sound.createAsync(klik, { volume });
      efek = sound;
      await sound.playAsync();
      return;
    }
    await efek.stopAsync();
    await efek.setPositionAsync(0);
    await efek.setVolumeAsync(volume);
    await efek.playAsync();
  } catch {}
};

export const bunyiKlik = (): void => {
  putarKlik(0.8);
};

// Respons pendek saat Zimo disentuh atau digeser.
export const bunyiZimo = (): void => {
  putarKlik(0.55);
};
