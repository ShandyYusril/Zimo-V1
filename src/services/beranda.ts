import { pilihTeks } from '../i18n';
import type { BerandaModel, HasilMakan, Makanan, SurveiModel } from '../types';
import { ambil, post } from './api';
import { authState, parseUser, perbaruiUser, setAuthUser } from './auth';
import { parseSurvei } from './survei';

export const namaMakanan = (m: { namaId: string; namaEn: string }): string =>
  pilihTeks(m.namaId, m.namaEn);

const KURANG_SEHAT = new Set(['Minuman Soda', 'Teh Manis', 'Keripik', 'Coklat', 'Biskuit']);
const AMBIGU = new Set(['Mie', 'Jus Jeruk']);

export const makananSehat = (m: { namaId: string }): boolean => !KURANG_SEHAT.has(m.namaId);
export const makananUntukGame = (m: { namaId: string }): boolean => !AMBIGU.has(m.namaId);

const parseMakanan = (json: any): Makanan => ({
  id: Number(json.id),
  kategori: json.kategori,
  namaId: json.nama_id,
  namaEn: json.nama_en,
  ikon: json.ikon ?? '',
  foto: json.foto ?? '',
  kalori: Number(json.kalori),
  protein: Number(json.protein),
  lemak: Number(json.lemak),
  karbo: Number(json.karbo),
});

// Database makanan jarang berubah, cukup diambil sekali
let cacheMakanan: Makanan[] | null = null;
export const daftarMakanan = async (): Promise<Makanan[]> => {
  if (cacheMakanan != null) return cacheMakanan;
  const hasil = await ambil('makanan/list.php');
  cacheMakanan = (hasil.data as any[]).map(parseMakanan);
  return cacheMakanan;
};

// AI menebak bahan & berat dari foto. Return (daftar, null) atau (null, pesan error)
export const kenaliMakanan = async (
  base64: string,
): Promise<[list: { nama: string; gram: number }[] | null, error: string | null]> => {
  const hasil = await post('makan/kenali.php', { gambar: base64 }, 45000);
  if (hasil.success !== true) return [null, hasil.message != null ? String(hasil.message) : null];
  return [
    (hasil.items as any[]).map((i) => ({ nama: String(i.nama), gram: Number(i.gram) })),
    null,
  ];
};

// Return (hasil, null) kalau sukses, atau (null, pesan error). items: [{nama, gram}]
export const simpanMakanan = async (
  jenis: string,
  menu: string,
  items: { nama: string; gram: number }[],
): Promise<[HasilMakan | null, string | null]> => {
  const hasil = await post('makan/simpan.php', {
    jenis,
    menu,
    items: items.map((i) => ({ nama: i.nama, gram: i.gram })),
  });
  if (hasil.success !== true) return [null, hasil.message != null ? String(hasil.message) : null];
  perbaruiUser(hasil);
  return [
    {
      kalori: Number(hasil.kalori),
      koin: Number(hasil.koin_didapat),
      protein: Number(hasil.protein),
      lemak: Number(hasil.lemak),
      karbo: Number(hasil.karbo),
      peringatanAlergi: Array.isArray(hasil.peringatan_alergi)
        ? (hasil.peringatan_alergi as any[]).map(String)
        : [],
      items: (hasil.items as any[]).map((i) => ({
        nama: String(i.nama),
        gram: Number(i.gram),
        kalori: Number(i.kalori),
      })),
    },
    null,
  ];
};

export const parseBeranda = (json: any): BerandaModel => {
  const a = json.asupan ?? {};
  const latar = String(json.latar ?? '');
  return {
    user: parseUser(json.user),
    survei: json.survei == null ? null : parseSurvei(json.survei as any),
    perluSurvei: json.perlu_survei === true,
    intervalSurvei: Number(json.interval_survei),
    asupan: {
      energi: Number(a.energi ?? 0),
      protein: Number(a.protein ?? 0),
      lemak: Number(a.lemak ?? 0),
      karbo: Number(a.karbo ?? 0),
    },
    latar: latar.length === 0 ? null : latar.split(','),
    baju: ((json.baju as any[]) ?? []).map((b) => ({
      kode: String(b.kode),
      posisi: String(b.posisi),
    })),
  };
};

// Beranda: data + survei terbaru + asupan hari ini + latar & baju yang dipakai
export const ambilBeranda = async (): Promise<BerandaModel> => {
  const model = parseBeranda(await ambil('beranda/data.php'));
  setAuthUser(model.user);
  return model;
};

export type { SurveiModel };
