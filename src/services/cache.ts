import AsyncStorage from '@react-native-async-storage/async-storage';

// Data terakhir dari server disimpan di memori + perangkat, supaya fitur langsung tampil saat dibuka
// lalu diperbarui diam-diam. Semua dihapus saat login/logout (lihat simpanToken).
type Isi = { data: any; waktu: number; hari: string };

const AWALAN = 'cache_v1_';
// Daftar teman berubah karena orang lain, jangan disimpan di perangkat
const HANYA_MEMORI = new Set(['teman']);

const memori = new Map<string, Isi>();
const urutan = new Map<string, number>();
const berjalan = new Map<string, Promise<any>>();
let generasi = 0;

const hariIni = (): string => new Date().toDateString();

// Dipanggil sekali saat aplikasi dibuka, setelah itu semua bacaan langsung dari memori
export const muatCache = async (): Promise<void> => {
  try {
    const kunci = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(AWALAN));
    for (const [k, isi] of await AsyncStorage.multiGet(kunci)) {
      if (isi != null) memori.set(k.slice(AWALAN.length), JSON.parse(isi));
    }
  } catch {
    // tanpa cache aplikasi tetap jalan, hanya lebih lambat
  }
};

// basi: menyesuaikan data dari hari sebelumnya (null = jangan dipakai)
export const bacaCache = <T>(kunci: string, basi?: (data: T) => T | null): { data: T } | null => {
  const isi = memori.get(kunci);
  if (isi == null) return null;
  if (basi == null || isi.hari === hariIni()) return { data: isi.data };
  const data = basi(isi.data);
  return data == null ? null : { data };
};

export const umurCache = (kunci: string): number => {
  const isi = memori.get(kunci);
  return isi == null ? Infinity : Date.now() - isi.waktu;
};

const simpan = (kunci: string, data: any): void => {
  const isi: Isi = { data, waktu: Date.now(), hari: hariIni() };
  memori.set(kunci, isi);
  if (!HANYA_MEMORI.has(kunci)) AsyncStorage.setItem(AWALAN + kunci, JSON.stringify(isi)).catch(() => {});
};

// Perubahan dari pengguna: permintaan yang sedang berjalan jadi kedaluwarsa dan tidak boleh menimpanya
export const ubahCache = (kunci: string, data: any): void => {
  urutan.set(kunci, (urutan.get(kunci) ?? 0) + 1);
  berjalan.delete(kunci);
  simpan(kunci, data);
};

// Ambil dari server lalu simpan. Permintaan yang sama tidak dikirim dua kali, kecuali paksa
export const segarkan = <T>(kunci: string, ambil: () => Promise<T>, paksa = false): Promise<T> => {
  const ada = berjalan.get(kunci);
  if (ada != null && !paksa) return ada;
  const gen = generasi;
  const nomor = (urutan.get(kunci) ?? 0) + 1;
  urutan.set(kunci, nomor);
  const janji: Promise<T> = ambil()
    .then((data) => {
      if (gen === generasi && urutan.get(kunci) === nomor) simpan(kunci, data);
      return data;
    })
    .finally(() => {
      if (berjalan.get(kunci) === janji) berjalan.delete(kunci);
    });
  berjalan.set(kunci, janji);
  return janji;
};

export const hapusCache = async (): Promise<void> => {
  generasi++;
  berjalan.clear();
  const kunci = [...memori.keys()].map((k) => AWALAN + k);
  memori.clear();
  await AsyncStorage.multiRemove(kunci).catch(() => {});
};
