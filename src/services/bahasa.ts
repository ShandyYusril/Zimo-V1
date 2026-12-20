import AsyncStorage from '@react-native-async-storage/async-storage';

import { setBahasaKode } from '../i18n';
import type { Bahasa } from '../types';
import { AppConfig } from './api';

// Bahasa aplikasi: 'id' atau 'en'. sudahPilih = false berarti pertama kali dibuka (layar pilih bahasa)
export const bahasaState: { kode: Bahasa; sudahPilih: boolean } = { kode: 'id', sudahPilih: false };

const listener = new Set<() => void>();

export const langganBahasa = (fn: () => void): (() => void) => {
  listener.add(fn);
  return () => listener.delete(fn);
};

export const muatBahasa = async (): Promise<void> => {
  const tersimpan = await AsyncStorage.getItem(AppConfig.kunciBahasa);
  bahasaState.sudahPilih = tersimpan != null;
  bahasaState.kode = tersimpan === 'en' ? 'en' : 'id';
  setBahasaKode(bahasaState.kode);
};

// segarkan = false untuk layar pilih bahasa pertama: halaman berikutnya dibuat baru jadi tidak perlu bangun ulang
export const gantiBahasa = async (nilai: Bahasa, segarkan: boolean = true): Promise<void> => {
  await AsyncStorage.setItem(AppConfig.kunciBahasa, nilai);
  bahasaState.sudahPilih = true;
  const berubah = bahasaState.kode !== nilai;
  bahasaState.kode = nilai;
  setBahasaKode(nilai);
  if (segarkan && berubah) {
    listener.forEach((fn) => fn());
    import('./pengingat')
      .then((m) => m.jadwalkanUlangPengingat())
      .catch(() => {});
  }
};

export const indo = (): boolean => bahasaState.kode === 'id';
