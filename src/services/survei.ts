import type { BerandaModel, JawabanSurvei, Kebutuhan, SurveiModel } from '../types';
import { ambil, post } from './api';
import { perbaruiUser } from './auth';
import { bacaCache, ubahCache } from './cache';

export const parseSurvei = (json: any): SurveiModel => ({
  id: Number(json.id),
  usia: Number(json.usia),
  tinggi: Number(json.tinggi),
  ideal: Number(json.ideal),
  hariLalu: Number(json.hari_lalu),
  berat: Number(json.berat),
  imt: Number(json.imt),
  gender: json.gender,
  aktivitas: json.aktivitas,
  alergi: json.alergi ?? '',
  sayur: json.sayur,
  minuman: json.minuman,
  status: json.status,
  kesemutan: json.kesemutan === true,
  kulitKering: json.kulit_kering === true,
  risikoAnemia: json.risiko_anemia === true,
  kebutuhan: parseKebutuhan(json.kebutuhan),
  createdAt: String(json.created_at ?? '').replace(' ', 'T'),
});

const parseKebutuhan = (json: any): Kebutuhan => ({
  energi: Number(json.energi),
  protein: Number(json.protein),
  lemak: Number(json.lemak),
  karbo: Number(json.karbo),
});

export const jawabanAwal = (): JawabanSurvei => ({
  namaKarakter: '',
  usia: 21,
  gender: 'L',
  tinggi: 170,
  berat: 60,
  aktivitas: 'sedang',
  alergi: '',
  kesemutan: false,
  kulitKering: false,
  sayur: '3x',
  minuman: 'seminggu',
});

export const jawabanJson = (j: JawabanSurvei): Record<string, any> => ({
  nama_karakter: j.namaKarakter,
  usia: j.usia,
  gender: j.gender,
  tinggi: j.tinggi,
  berat: j.berat,
  aktivitas: j.aktivitas,
  alergi: j.alergi,
  kesemutan: j.kesemutan,
  kulit_kering: j.kulitKering,
  sayur: j.sayur,
  minuman: j.minuman,
});

// Return (hasil, null) kalau sukses, atau (null, pesan error)
export const simpanSurvei = async (
  jawaban: JawabanSurvei,
): Promise<[SurveiModel | null, string | null]> => {
  const hasil = await post('survei/simpan.php', jawabanJson(jawaban));
  if (hasil.success !== true) return [null, hasil.message != null ? String(hasil.message) : null];
  perbaruiUser(hasil);
  const survei = parseSurvei(hasil.survei);
  // Beranda langsung memakai hasil baru (bentuk tubuh Zimo, kebutuhan harian)
  const beranda = bacaCache<BerandaModel>('beranda');
  if (beranda != null) ubahCache('beranda', { ...beranda.data, survei, perluSurvei: false });
  return [survei, null];
};

// Terbaru dulu
export const riwayatSurvei = async (): Promise<SurveiModel[]> => {
  const hasil = await ambil('survei/riwayat.php');
  return (hasil.data as any[]).map(parseSurvei);
};
