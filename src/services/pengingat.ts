import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { t } from '../i18n';
import type { StreakStatus } from '../types';
import { ambilStreak } from './gamifikasi';

export type JenisPengingat = 'sarapan' | 'makan_siang' | 'makan_malam' | 'camilan' | 'custom';

export interface JadwalPengingat {
  id: string;
  jenis: JenisPengingat;
  jam: string;
  aktif: boolean;
  label?: string;
}

export interface PengaturanPengingat {
  aktif: boolean;
  jadwal: JadwalPengingat[];
  streakAktif: boolean;
  jamStreak: string;
}

export interface HasilTerapkanPengingat {
  tersimpan: boolean;
  izin: boolean;
  notifikasi: boolean;
}

const KUNCI_PENGINGAT = 'pengingat_zimo_v1';
const PREFIX_MAKAN = 'zimo-makan-';
const PREFIX_STREAK = 'zimo-streak-';
const KANAL_MAKAN = 'zimo-pengingat-makan';
const KANAL_STREAK = 'zimo-pengingat-streak';
const HARI_STREAK = 8;

const JAM_DEFAULT: Record<JenisPengingat, string> = {
  sarapan: '07:00',
  makan_siang: '12:00',
  makan_malam: '19:00',
  camilan: '16:00',
  custom: '12:00',
};

const JENIS_SAH: JenisPengingat[] = ['sarapan', 'makan_siang', 'makan_malam', 'camilan', 'custom'];

const pengaturanAwal = (): PengaturanPengingat => ({
  aktif: true,
  jadwal: [
    { id: 'sarapan', jenis: 'sarapan', jam: '07:00', aktif: true },
    { id: 'makan_siang', jenis: 'makan_siang', jam: '12:00', aktif: true },
    { id: 'makan_malam', jenis: 'makan_malam', jam: '19:00', aktif: true },
  ],
  streakAktif: true,
  jamStreak: '19:30',
});

const duaDigit = (n: number): string => String(n).padStart(2, '0');

export const rapikanJam = (teks: string): string | null => {
  const cocok = String(teks ?? '').trim().match(/^(\d{1,2})[:.](\d{1,2})$/);
  if (!cocok) return null;
  const jam = Number(cocok[1]);
  const menit = Number(cocok[2]);
  if (!Number.isFinite(jam) || !Number.isFinite(menit) || jam > 23 || menit > 59) return null;
  return `${duaDigit(jam)}:${duaDigit(menit)}`;
};

const pecahJam = (jam: string): [number, number] => {
  const [h, m] = jam.split(':').map(Number);
  return [Number.isFinite(h) ? h : 0, Number.isFinite(m) ? m : 0];
};

const kodeTanggal = (d: Date): string =>
  `${d.getFullYear()}-${duaDigit(d.getMonth() + 1)}-${duaDigit(d.getDate())}`;

export const namaJadwal = (j: JadwalPengingat): string => {
  if (j.jenis === 'custom') return j.label?.trim() || t('pengingat_custom');
  return t(`pengingat_${j.jenis}`);
};

const parseJadwal = (mentah: any, i: number): JadwalPengingat | null => {
  if (mentah == null || typeof mentah !== 'object') return null;
  const jenis: JenisPengingat = JENIS_SAH.includes(mentah.jenis) ? mentah.jenis : 'custom';
  const jam = rapikanJam(String(mentah.jam ?? '')) ?? JAM_DEFAULT[jenis];
  const label = typeof mentah.label === 'string' && mentah.label.trim().length > 0 ? mentah.label.trim().slice(0, 30) : undefined;
  return {
    id: typeof mentah.id === 'string' && mentah.id.length > 0 ? mentah.id : `custom-${i}-${Date.now()}`,
    jenis,
    jam,
    aktif: mentah.aktif !== false,
    ...(label != null ? { label } : {}),
  };
};

export const bacaPengingat = async (): Promise<PengaturanPengingat> => {
  const awal = pengaturanAwal();
  try {
    const mentah = await AsyncStorage.getItem(KUNCI_PENGINGAT);
    if (mentah == null) return awal;
    const data = JSON.parse(mentah);
    if (data == null || typeof data !== 'object') return awal;
    const jadwal = Array.isArray(data.jadwal)
      ? data.jadwal.map(parseJadwal).filter((x: JadwalPengingat | null): x is JadwalPengingat => x != null)
      : awal.jadwal;
    return {
      aktif: data.aktif !== false,
      jadwal,
      streakAktif: data.streakAktif !== false,
      jamStreak: rapikanJam(String(data.jamStreak ?? '')) ?? awal.jamStreak,
    };
  } catch {
    return awal;
  }
};

export const simpanPengaturanPengingat = async (set: PengaturanPengingat): Promise<void> => {
  await AsyncStorage.setItem(KUNCI_PENGINGAT, JSON.stringify(set));
};

let sudahSiap = false;

export const siapkanNotifikasi = async (): Promise<void> => {
  if (sudahSiap || Platform.OS === 'web') return;
  sudahSiap = true;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(KANAL_MAKAN, {
        name: t('kanal_makan_nama'),
        description: t('kanal_makan_desc'),
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 250, 180, 250],
        lightColor: '#FFE600',
        enableVibrate: true,
        enableLights: true,
        showBadge: true,
      });
      await Notifications.setNotificationChannelAsync(KANAL_STREAK, {
        name: t('kanal_streak_nama'),
        description: t('kanal_streak_desc'),
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 250, 180, 250],
        lightColor: '#F2444A',
        enableVibrate: true,
        enableLights: true,
        showBadge: true,
      });
    }
  } catch {
    // Notifikasi tidak tersedia di lingkungan ini (mis. web atau Expo Go tertentu)
  }
};

export const izinNotifikasiSekarang = async (): Promise<boolean> => {
  if (Platform.OS === 'web') return false;
  await siapkanNotifikasi();
  try {
    const izin = await Notifications.getPermissionsAsync();
    return izin.granted === true;
  } catch {
    return false;
  }
};

export const mintaIzinNotifikasi = async (minta = true): Promise<boolean> => {
  if (Platform.OS === 'web') return false;
  await siapkanNotifikasi();
  try {
    let izin = await Notifications.getPermissionsAsync();
    if (!izin.granted && minta) izin = await Notifications.requestPermissionsAsync();
    return izin.granted === true;
  } catch {
    return false;
  }
};

const kanalUntuk = (kanal: string): string | undefined => (Platform.OS === 'android' ? kanal : undefined);

const bersihkanJadwal = async (prefix: string): Promise<void> => {
  if (Platform.OS === 'web') return;
  try {
    const semua = await Notifications.getAllScheduledNotificationsAsync();
    const cocok = semua.filter((n) => n.identifier.startsWith(prefix));
    await Promise.all(cocok.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {})));
  } catch {
    // abaikan jika modul notifikasi belum siap
  }
};

const jadwalkanMakan = async (set: PengaturanPengingat): Promise<void> => {
  if (!set.aktif) return;
  for (const j of set.jadwal) {
    if (!j.aktif) continue;
    const jam = rapikanJam(j.jam);
    if (jam == null) continue;
    const [h, m] = pecahJam(jam);
    const nama = namaJadwal(j);
    const kanal = kanalUntuk(KANAL_MAKAN);
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: `${PREFIX_MAKAN}${j.id}`,
        content: {
          title: t('notif_makan_judul', { label: nama }),
          body: t('notif_makan_isi', { label: nama }),
          sound: 'default',
          data: { tipe: 'pengingat_makan', id: j.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: h,
          minute: m,
          ...(kanal != null ? { channelId: kanal } : {}),
        },
      });
    } catch {
      // lewati satu jadwal yang gagal agar jadwal lain tetap terpasang
    }
  }
};

const jadwalkanStreak = async (set: PengaturanPengingat, sudahHariIni: boolean): Promise<void> => {
  const jam = rapikanJam(set.jamStreak) ?? '19:30';
  const [h, m] = pecahJam(jam);
  const sekarang = new Date();
  const kanal = kanalUntuk(KANAL_STREAK);
  for (let i = 0; i < HARI_STREAK; i++) {
    const waktu = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate() + i, h, m, 0, 0);
    if (waktu.getTime() <= Date.now() + 30000) continue;
    if (i === 0 && sudahHariIni) continue;
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: `${PREFIX_STREAK}${kodeTanggal(waktu)}`,
        content: {
          title: t('notif_streak_judul'),
          body: t('notif_streak_isi'),
          sound: 'default',
          data: { tipe: 'pengingat_streak', tanggal: kodeTanggal(waktu) },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: waktu,
          ...(kanal != null ? { channelId: kanal } : {}),
        },
      });
    } catch {
      // lanjutkan hari berikutnya
    }
  }
};

const perluNotifikasi = (set: PengaturanPengingat): boolean =>
  (set.aktif && set.jadwal.some((j) => j.aktif)) || set.streakAktif;

export const terapkanPengingat = async (
  set: PengaturanPengingat,
  opsi?: { sudahStreakHariIni?: boolean },
): Promise<HasilTerapkanPengingat> => {
  try {
    await simpanPengaturanPengingat(set);
  } catch {
    return { tersimpan: false, izin: false, notifikasi: false };
  }
  await siapkanNotifikasi();
  if (Platform.OS === 'web') return { tersimpan: true, izin: false, notifikasi: false };

  if (!perluNotifikasi(set)) {
    await bersihkanJadwal(PREFIX_MAKAN);
    await bersihkanJadwal(PREFIX_STREAK);
    return { tersimpan: true, izin: true, notifikasi: true };
  }

  const izin = await mintaIzinNotifikasi(true);
  if (!izin) {
    await bersihkanJadwal(PREFIX_MAKAN);
    await bersihkanJadwal(PREFIX_STREAK);
    return { tersimpan: true, izin: false, notifikasi: false };
  }

  try {
    await bersihkanJadwal(PREFIX_MAKAN);
    await bersihkanJadwal(PREFIX_STREAK);
    if (set.aktif) await jadwalkanMakan(set);
    if (set.streakAktif) {
      let sudah = opsi?.sudahStreakHariIni;
      if (sudah == null) {
        const streak = await ambilStreak().catch(() => null);
        sudah = streak != null && (streak.aktif || streak.sudahHariIni);
      }
      await jadwalkanStreak(set, sudah === true);
    }
    return { tersimpan: true, izin: true, notifikasi: true };
  } catch {
    return { tersimpan: true, izin: true, notifikasi: false };
  }
};

export const sinkronkanPengingatStreak = async (status?: StreakStatus | null): Promise<void> => {
  if (Platform.OS === 'web') return;
  const set = await bacaPengingat();
  if (!set.streakAktif) return;
  await siapkanNotifikasi();
  if (!(await izinNotifikasiSekarang())) return;
  try {
    let sudah: boolean;
    if (status != null) {
      sudah = status.aktif || status.sudahHariIni;
    } else {
      const streak = await ambilStreak().catch(() => null);
      sudah = streak != null && (streak.aktif || streak.sudahHariIni);
    }
    await bersihkanJadwal(PREFIX_STREAK);
    await jadwalkanStreak(set, sudah);
  } catch {
    // biarkan jadwal lama jika penyusunan ulang gagal
  }
};

export const jadwalkanUlangPengingat = async (): Promise<void> => {
  if (Platform.OS === 'web') return;
  await siapkanNotifikasi();
  if (!(await izinNotifikasiSekarang())) return;
  const set = await bacaPengingat();
  try {
    await bersihkanJadwal(PREFIX_MAKAN);
    await bersihkanJadwal(PREFIX_STREAK);
    if (set.aktif) await jadwalkanMakan(set);
    if (set.streakAktif) {
      const streak = await ambilStreak().catch(() => null);
      const sudah = streak != null && (streak.aktif || streak.sudahHariIni);
      await jadwalkanStreak(set, sudah);
    }
  } catch {
    // abaikan
  }
};

export const kirimNotifikasiUji = async (): Promise<boolean> => {
  if (Platform.OS === 'web') return false;
  await siapkanNotifikasi();
  const izin = await mintaIzinNotifikasi(true);
  if (!izin) return false;
  try {
    const kanal = kanalUntuk(KANAL_MAKAN);
    await Notifications.scheduleNotificationAsync({
      identifier: `zimo-uji-${Date.now()}`,
      content: {
        title: t('pengingat_uji_judul'),
        body: t('pengingat_uji_isi'),
        sound: 'default',
        data: { tipe: 'uji' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 2,
        repeats: false,
        ...(kanal != null ? { channelId: kanal } : {}),
      },
    });
    return true;
  } catch {
    return false;
  }
};
