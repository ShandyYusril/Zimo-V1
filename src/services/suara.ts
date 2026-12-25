import { Platform } from 'react-native';
import { Asset } from 'expo-asset';
import { Audio, InterruptionModeAndroid } from 'expo-av';

const backsound = require('../../assets/sounds/backsound.mp3');
const klik = require('../../assets/sounds/klik.wav');

let musik: Audio.Sound | null = null;
let musikAktif = false;
let modeSiap: Promise<void> | null = null;

const siapkanMode = (): Promise<void> => {
  // Tanpa rebut audio focus, supaya suara klik tidak mematikan backsound
  modeSiap ??= Audio.setAudioModeAsync({
    playsInSilentModeIOS: true,
    interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
    shouldDuckAndroid: false,
    playThroughEarpieceAndroid: false,
    staysActiveInBackground: false,
  }).catch(() => {});
  return modeSiap;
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

// ---------- Suara klik ----------
// Dimuat sekali di awal, lalu diputar tanpa menunggu apa pun saat jari menyentuh layar.

// Web: Web Audio memutar dari memori, jauh lebih cepat daripada elemen <audio>
let konteks: any = null;
let bufferKlik: any = null;

// Native: beberapa pemutar bergantian, jadi ketukan cepat tidak menunggu bunyi sebelumnya berhenti
const JUMLAH_PEMUTAR = 4;
let pemutar: Audio.Sound[] = [];
let giliran = 0;

let siapKlik: Promise<void> | null = null;

export const siapkanKlik = (): Promise<void> => {
  siapKlik ??= (async () => {
    if (Platform.OS === 'web') {
      const w = globalThis as any;
      const Konteks = w.AudioContext ?? w.webkitAudioContext;
      if (!Konteks) return;
      konteks = new Konteks({ latencyHint: 'interactive' });
      const data = await (await fetch(Asset.fromModule(klik).uri)).arrayBuffer();
      bufferKlik = await konteks.decodeAudioData(data);
      return;
    }
    await siapkanMode();
    const hasil = await Promise.all(
      Array.from({ length: JUMLAH_PEMUTAR }, () => Audio.Sound.createAsync(klik, { volume: 0.8 })),
    );
    pemutar = hasil.map((h) => h.sound);
  })().catch(() => {
    siapKlik = null;
  });
  return siapKlik;
};

const putarKlik = (volume: number): void => {
  if (konteks != null) {
    // Browser menahan audio sampai ada sentuhan pertama
    if (konteks.state !== 'running') konteks.resume().catch(() => {});
    if (bufferKlik == null) return;
    const sumber = konteks.createBufferSource();
    const gain = konteks.createGain();
    gain.gain.value = volume;
    sumber.buffer = bufferKlik;
    sumber.connect(gain).connect(konteks.destination);
    sumber.start();
    return;
  }
  if (pemutar.length === 0) {
    siapkanKlik();
    return;
  }
  const p = pemutar[giliran];
  giliran = (giliran + 1) % pemutar.length;
  // Satu perintah native: mundur ke awal + volume + putar
  p.setStatusAsync({ positionMillis: 0, volume, shouldPlay: true }).catch(() => {});
};

// Bunyi saat jari menyentuh layar (dipanggil sekali di App.tsx untuk semua sentuhan)
let sentuhanTerakhir = 0;
export const bunyiSentuh = (): void => {
  sentuhanTerakhir = Date.now();
  putarKlik(0.8);
};

// Aksi tombol baru jalan saat jari dilepas. Kalau sentuhannya baru saja berbunyi, jangan
// bunyi lagi: bunyi kedua itulah yang terdengar seperti terlambat.
const JEDA_GANDA = 400;
const bunyiAksi = (volume: number): void => {
  if (Date.now() - sentuhanTerakhir < JEDA_GANDA) return;
  putarKlik(volume);
};

export const bunyiKlik = (): void => bunyiAksi(0.8);

// Respons pendek saat Zimo disentuh atau digeser.
export const bunyiZimo = (): void => bunyiAksi(0.55);
