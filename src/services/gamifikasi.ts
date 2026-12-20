import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Leaderboard, StreakStatus } from '../types';
import { ambil, get, post } from './api';
import { authState, perbaruiUser } from './auth';

export const streakKosong = (): StreakStatus => ({
  aktif: false,
  hari: 0,
  terbaik: 0,
  sudahHariIni: false,
  bisaPulihkan: false,
  terakhir: null,
});

const parseStreak = (json: any): StreakStatus => ({
  aktif: json.aktif === true,
  hari: parseInt(String(json.hari), 10) || 0,
  terbaik: parseInt(String(json.terbaik), 10) || 0,
  sudahHariIni: json.sudah_hari_ini === true,
  bisaPulihkan: json.bisa_pulihkan === true,
  terakhir: json.terakhir ?? null,
});

// Endpoint streak di server lama bisa belum tersedia (404). Simpan riwayat
// kunjungan di perangkat agar streak tetap berjalan dan panel tidak error.
const KUNCI_LOKAL = 'streak_lokal_v1';

const kodeTanggal = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const tanggalGeser = (selisih: number): string => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + selisih);
  return kodeTanggal(d);
};

const bacaTanggalLokal = async (): Promise<string[]> => {
  try {
    const mentah = await AsyncStorage.getItem(KUNCI_LOKAL);
    if (mentah == null) return [];
    const data = JSON.parse(mentah);
    return Array.isArray(data) ? data.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

const simpanTanggalLokal = async (tanggal: string[]): Promise<void> => {
  try {
    const unik = Array.from(new Set(tanggal)).sort().slice(-400);
    await AsyncStorage.setItem(KUNCI_LOKAL, JSON.stringify(unik));
  } catch {
    // abaikan kegagalan penyimpanan lokal
  }
};

const hitungLokal = (tanggal: string[]): StreakStatus => {
  const unik = Array.from(new Set(tanggal)).sort();
  const set = new Set(unik);
  const aktif = set.has(tanggalGeser(0));
  let hari = 0;
  while (set.has(tanggalGeser(-hari))) hari++;

  let terbaik = 0;
  let rangkaian = 0;
  let sebelumnya: number | null = null;
  for (const kode of unik) {
    const waktu = new Date(`${kode}T12:00:00`).getTime();
    if (sebelumnya != null && Math.round((waktu - sebelumnya) / 86400000) === 1) rangkaian++;
    else rangkaian = 1;
    if (rangkaian > terbaik) terbaik = rangkaian;
    sebelumnya = waktu;
  }

  return {
    aktif,
    hari,
    terbaik,
    sudahHariIni: aktif,
    // Pemulihan butuh server (biaya koin tercatat di database), jadi hanya
    // ditawarkan saat server streak sudah tersedia.
    bisaPulihkan: false,
    terakhir: unik.length > 0 ? unik[unik.length - 1] : null,
  };
};

const bacaStreakLokal = async (): Promise<StreakStatus> => hitungLokal(await bacaTanggalLokal());

const catatStreakLokal = async (): Promise<StreakStatus> => {
  const tanggal = await bacaTanggalLokal();
  const hariIni = tanggalGeser(0);
  if (!tanggal.includes(hariIni)) {
    tanggal.push(hariIni);
    await simpanTanggalLokal(tanggal);
  }
  return hitungLokal(tanggal);
};

export const pingStreak = async (): Promise<StreakStatus> => {
  const hasil = await post('streak/ping.php', {});
  if (hasil.success === true && hasil.streak != null) {
    try {
      return parseStreak(hasil.streak);
    } catch {
      return catatStreakLokal();
    }
  }
  return catatStreakLokal();
};

export const ambilStreak = async (): Promise<StreakStatus> => {
  const hasil = await get('streak/data.php');
  if (hasil.success === true && hasil.streak != null) {
    try {
      return parseStreak(hasil.streak);
    } catch {
      return bacaStreakLokal();
    }
  }
  if (hasil.status === 401) throw new Error(String(hasil.message ?? 'Sesi habis, silakan login ulang'));
  return bacaStreakLokal();
};

export const pulihkanStreak = async (): Promise<StreakStatus | null> => {
  const hasil = await post('streak/pulihkan.php', {});
  if (hasil.success !== true || hasil.streak == null) return null;
  try {
    perbaruiUser(hasil);
    return parseStreak(hasil.streak);
  } catch {
    return null;
  }
};

export const leaderboard = async (): Promise<Leaderboard> => {
  try {
    const hasil = await ambil('leaderboard/list.php');
    return {
      data: (hasil.data as any[]).map((e) => ({
        peringkat: parseInt(String(e.peringkat), 10) || 0,
        nama: e.nama ?? '',
        namaKarakter: e.nama_karakter ?? '',
        poin: parseInt(String(e.poin), 10) || 0,
        saya: e.saya === true,
      })),
      peringkatSaya: parseInt(String(hasil.peringkat_saya), 10) || 0,
      offline: false,
    };
  } catch (e) {
    const user = authState.user;
    if (user == null) throw e;
    // Server lama belum memiliki endpoint leaderboard. Tampilkan skor sendiri
    // agar panel tetap bisa dibuka sampai backend selesai diperbarui.
    return {
      data: [
        {
          peringkat: 1,
          nama: user.nama,
          namaKarakter: user.namaKarakter.length === 0 ? user.nama : user.namaKarakter,
          poin: user.koin,
          saya: true,
        },
      ],
      peringkatSaya: 1,
      offline: true,
    };
  }
};
