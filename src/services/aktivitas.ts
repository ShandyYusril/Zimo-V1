import { pilihTeks } from '../i18n';
import type { Informasi, Olahraga, Quest } from '../types';
import { ambil, post } from './api';
import { perbaruiUser } from './auth';

const parseOlahraga = (json: any): Olahraga => ({
  id: Number(json.id),
  namaId: json.nama_id ?? '',
  namaEn: json.nama_en ?? '',
  ikon: json.ikon ?? '',
});

const parseInformasi = (json: any): Informasi => ({
  id: Number(json.id),
  ikon: json.ikon ?? '',
  judulId: json.judul_id ?? '',
  judulEn: json.judul_en ?? '',
  isiId: json.isi_id ?? '',
  isiEn: json.isi_en ?? '',
  fakta: json.fakta === true,
});

const parseQuest = (json: any): Quest => ({
  id: Number(json.id),
  target: Number(json.target),
  progres: Number(json.progres),
  hadiah: Number(json.hadiah),
  kode: json.kode,
  judulId: json.judul_id ?? '',
  judulEn: json.judul_en ?? '',
  diklaim: json.diklaim === true,
  manual: json.manual === true,
});

export const namaOlahraga = (o: Olahraga): string => pilihTeks(o.namaId, o.namaEn);
export const judulInformasi = (i: Informasi): string => pilihTeks(i.judulId, i.judulEn);
export const isiInformasi = (i: Informasi): string => pilihTeks(i.isiId, i.isiEn);
export const judulQuest = (q: Quest): string => pilihTeks(q.judulId, q.judulEn);

export const daftarOlahraga = async (): Promise<Olahraga[]> => {
  const hasil = await ambil('olahraga/list.php');
  return (hasil.data as any[]).map(parseOlahraga);
};

// error null = sukses; kalori = kalori terbakar
export const catatOlahraga = async (
  olahragaId: number,
  menit: number,
): Promise<{ kalori: number; koin: number; error: string | null }> => {
  const hasil = await post('olahraga/simpan.php', { olahraga_id: olahragaId, menit });
  if (hasil.success !== true) {
    return { kalori: 0, koin: 0, error: hasil.message != null ? String(hasil.message) : null };
  }
  perbaruiUser(hasil);
  return { kalori: Number(hasil.kalori), koin: Number(hasil.koin_didapat), error: null };
};

export const daftarInformasi = async (): Promise<Informasi[]> => {
  const hasil = await ambil('informasi/list.php');
  return (hasil.data as any[]).map(parseInformasi);
};

export const daftarQuest = async (): Promise<Quest[]> => {
  const hasil = await ambil('quest/list.php');
  return (hasil.data as any[]).map(parseQuest);
};

export const catatQuest = async (kode: string): Promise<void> => {
  await post('quest/catat.php', { kode });
};

// Return koin yang didapat, atau null kalau gagal
export const klaimQuest = async (questId: number): Promise<number | null> => {
  const hasil = await post('quest/klaim.php', { quest_id: questId });
  if (hasil.success !== true) return null;
  perbaruiUser(hasil);
  return Number(hasil.koin_didapat);
};

// Return koin yang didapat dari permainan
export const selesaiGame = async (skor: number): Promise<number> => {
  const hasil = await post('game/selesai.php', { skor });
  if (hasil.success !== true) return 0;
  perbaruiUser(hasil);
  return Number(hasil.koin_didapat);
};
