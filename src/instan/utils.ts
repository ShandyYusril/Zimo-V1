import type { ImageSourcePropType } from 'react-native';

import { FOTO_MAKANAN, GAMBAR } from '../assets';
import { pilihTeks } from '../i18n';
import type { CeritaInstan, Makanan } from '../types';

export interface ItemRekomendasi {
  makanan: Makanan;
  alasanKey: string;
}

export interface RekomendasiGizi {
  kunci: 'kurus' | 'normal' | 'berlebih' | 'obesitas';
  judulKey: string;
  pesanKey: string;
  daftar: ItemRekomendasi[];
}

export const sumberFotoInstan = (c: Pick<CeritaInstan, 'foto' | 'sumberFoto'>): ImageSourcePropType => {
  if (c.sumberFoto === 'aset') return FOTO_MAKANAN[c.foto] ?? FOTO_MAKANAN.nasi ?? GAMBAR.zimo_normal;
  return { uri: c.foto };
};

export const WARNA_AVATAR = [
  { latar: '#F29CC0', teks: '#7A2148' },
  { latar: '#F4C91C', teks: '#5C4700' },
  { latar: '#8BAE36', teks: '#FFFFFF' },
  { latar: '#24A5C3', teks: '#FFFFFF' },
  { latar: '#F5820D', teks: '#FFFFFF' },
  { latar: '#C6E37F', teks: '#3F5410' },
  { latar: '#F2444A', teks: '#FFFFFF' },
  { latar: '#B9A7E0', teks: '#3B2A66' },
];

export const warnaAvatar = (id: number): { latar: string; teks: string } =>
  WARNA_AVATAR[Math.abs(id) % WARNA_AVATAR.length];

export const inisialNama = (nama: string, namaKarakter = ''): string => {
  const dasar = (namaKarakter || nama || '?').trim();
  const bagian = dasar.split(/\s+/).filter(Boolean);
  if (bagian.length === 0) return '?';
  return `${bagian[0][0] ?? ''}${bagian[1]?.[0] ?? ''}`.toUpperCase();
};

export const waktuRelatif = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const waktu = Date.parse(iso);
  if (Number.isNaN(waktu)) return '';
  const selisih = Math.max(0, Date.now() - waktu);
  const menit = Math.floor(selisih / 60000);
  if (menit < 1) return pilihTeks('baru saja', 'just now');
  if (menit < 60) return pilihTeks(`${menit}m lalu`, `${menit}m ago`);
  const jam = Math.floor(menit / 60);
  if (jam < 24) return pilihTeks(`${jam}j lalu`, `${jam}h ago`);
  const hari = Math.floor(jam / 24);
  if (hari === 1) return pilihTeks('kemarin', 'yesterday');
  return pilihTeks(`${hari}h lalu`, `${hari}d ago`);
};

export const jamMenit = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
};

export interface KelompokCerita {
  penulis: CeritaInstan['penulis'];
  saya: boolean;
  cerita: CeritaInstan[];
}

export const kelompokkanCerita = (cerita: CeritaInstan[]): KelompokCerita[] => {
  const peta = new Map<string, KelompokCerita>();
  for (const c of cerita) {
    const kunci = String(c.penulis.id);
    const ada = peta.get(kunci);
    if (ada) ada.cerita.push(c);
    else peta.set(kunci, { penulis: c.penulis, saya: c.saya, cerita: [c] });
  }
  const hasil = Array.from(peta.values());
  hasil.sort((a, b) => {
    if (a.saya !== b.saya) return a.saya ? -1 : 1;
    const wa = Date.parse(a.cerita[0]?.dibuat ?? '') || 0;
    const wb = Date.parse(b.cerita[0]?.dibuat ?? '') || 0;
    return wb - wa;
  });
  return hasil;
};

// Daftar datar cerita + posisi awal tiap kelompok, untuk penonton story
export const ratakanKelompok = (kelompok: KelompokCerita[]): { daftar: CeritaInstan[]; awal: Record<string, number> } => {
  const daftar: CeritaInstan[] = [];
  const awal: Record<string, number> = {};
  for (const k of kelompok) {
    awal[String(k.penulis.id)] = daftar.length;
    daftar.push(...k.cerita);
  }
  return { daftar, awal };
};

const alasanUntuk = (m: Makanan, alasanKey: string): ItemRekomendasi => ({ makanan: m, alasanKey });

const ambilDaftar = (
  semua: Makanan[],
  daftar: [string, string][],
): ItemRekomendasi[] => {
  const hasil: ItemRekomendasi[] = [];
  for (const [nama, alasanKey] of daftar) {
    const m = semua.find((x) => x.namaId.toLowerCase() === nama.toLowerCase());
    if (m) hasil.push(alasanUntuk(m, alasanKey));
  }
  return hasil;
};

export const rekomendasiGizi = (status: string | null | undefined, makanan: Makanan[]): RekomendasiGizi => {
  const kunci: RekomendasiGizi['kunci'] =
    status === 'kurus' || status === 'normal' || status === 'berlebih' || status === 'obesitas' ? status : 'normal';

  if (kunci === 'kurus') {
    return {
      kunci,
      judulKey: 'rek_judul_kurus',
      pesanKey: 'rek_pesan_kurus',
      daftar: ambilDaftar(makanan, [
        ['Daging Ayam', 'rek_alasan_protein'],
        ['Ikan Salmon', 'rek_alasan_lemak_sehat'],
        ['Telur', 'rek_alasan_protein'],
        ['Tempe', 'rek_alasan_protein'],
        ['Nasi Putih', 'rek_alasan_energi'],
        ['Roti Gandum', 'rek_alasan_energi'],
        ['Susu', 'rek_alasan_kalsium'],
        ['Kacang Tanah', 'rek_alasan_lemak_sehat'],
      ]),
    };
  }
  if (kunci === 'normal') {
    return {
      kunci,
      judulKey: 'rek_judul_normal',
      pesanKey: 'rek_pesan_normal',
      daftar: ambilDaftar(makanan, [
        ['Nasi Putih', 'rek_alasan_energi'],
        ['Daging Ayam', 'rek_alasan_protein'],
        ['Bayam', 'rek_alasan_serat'],
        ['Apel', 'rek_alasan_vitamin'],
        ['Telur', 'rek_alasan_protein'],
        ['Tempe', 'rek_alasan_protein'],
        ['Jeruk', 'rek_alasan_vitamin'],
        ['Brokoli', 'rek_alasan_serat'],
      ]),
    };
  }
  if (kunci === 'berlebih') {
    return {
      kunci,
      judulKey: 'rek_judul_berlebih',
      pesanKey: 'rek_pesan_berlebih',
      daftar: ambilDaftar(makanan, [
        ['Brokoli', 'rek_alasan_serat'],
        ['Bayam', 'rek_alasan_serat'],
        ['Timun', 'rek_alasan_rendah_kalori'],
        ['Selada', 'rek_alasan_rendah_kalori'],
        ['Daging Ayam', 'rek_alasan_protein_rendah_lemak'],
        ['Tahu', 'rek_alasan_protein_rendah_lemak'],
        ['Udang', 'rek_alasan_protein_rendah_lemak'],
        ['Semangka', 'rek_alasan_rendah_kalori'],
        ['Melon', 'rek_alasan_rendah_kalori'],
        ['Ubi', 'rek_alasan_karbo_kompleks'],
      ]),
    };
  }
  return {
    kunci: 'obesitas',
    judulKey: 'rek_judul_obesitas',
    pesanKey: 'rek_pesan_obesitas',
    daftar: ambilDaftar(makanan, [
      ['Kangkung', 'rek_alasan_serat'],
      ['Brokoli', 'rek_alasan_serat'],
      ['Bayam', 'rek_alasan_serat'],
      ['Timun', 'rek_alasan_rendah_kalori'],
      ['Tomat', 'rek_alasan_rendah_kalori'],
      ['Selada', 'rek_alasan_rendah_kalori'],
      ['Tahu', 'rek_alasan_protein_rendah_lemak'],
      ['Daging Ayam', 'rek_alasan_protein_rendah_lemak'],
      ['Udang', 'rek_alasan_protein_rendah_lemak'],
      ['Semangka', 'rek_alasan_rendah_kalori'],
      ['Melon', 'rek_alasan_rendah_kalori'],
      ['Ubi', 'rek_alasan_karbo_kompleks'],
    ]),
  };
};

export const pesanKecocokanInstan = (status: string | null | undefined, kalori: number): string => {
  const kunci =
    status === 'kurus' || status === 'normal' || status === 'berlebih' || status === 'obesitas' ? status : 'umum';
  const n = String(Math.round(kalori));
  switch (kunci) {
    case 'kurus':
      return pilihTeks(
        `Buat status gizi kurus, ${n} kkal ini pas jadi tambahan energi. Lengkapi proteinnya kalau porsinya masih ringan.`,
        `For an underweight status, ${n} kcal is a good energy boost. Add protein if the portion still feels light.`,
      );
    case 'normal':
      return pilihTeks(
        `Cocok buat status gizimu yang normal. Seimbangkan dengan sayur dan protein di makan berikutnya.`,
        `Fits your normal status well. Balance it with vegetables and protein at your next meal.`,
      );
    case 'berlebih':
      return pilihTeks(
        `Buat status gizi berlebih, nikmati porsi wajar dan imbangi dengan sayur serta protein tanpa lemak. Total ${n} kkal.`,
        `For an overweight status, enjoy a moderate portion and balance it with vegetables and lean protein. ${n} kcal total.`,
      );
    case 'obesitas':
      return pilihTeks(
        `Buat status gizimu, ambil porsi kecil, perbanyak sayur, dan pilih protein tanpa lemak. Total ${n} kkal.`,
        `For your status, keep the portion small, load up on vegetables, and choose lean protein. ${n} kcal total.`,
      );
    default:
      return pilihTeks(
        'Gizinya dihitung dari bahan yang dikenali. Isi survei biar rekomendasinya makin pas buatmu.',
        'Nutrition is estimated from the recognised ingredients. Take the survey for tailored recommendations.',
      );
  }
};

export const persenMakro = (gizi: { protein: number; lemak: number; karbo: number }): { protein: number; lemak: number; karbo: number } => {
  const total = gizi.protein * 4 + gizi.lemak * 9 + gizi.karbo * 4;
  if (total <= 0) return { protein: 33, lemak: 34, karbo: 33 };
  const p = (nilai: number) => Math.max(1, Math.round((nilai / total) * 100));
  return { protein: p(gizi.protein * 4), lemak: p(gizi.lemak * 9), karbo: p(gizi.karbo * 4) };
};
