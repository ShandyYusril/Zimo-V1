// Model data aplikasi (sama dengan model Dart di Flutter)

export type Bahasa = 'id' | 'en';

export interface UserModel {
  id: number;
  nama: string;
  email: string;
  namaKarakter: string;
  koin: number;
  punyaPassword: boolean;
  sudahSurvei: boolean;
}

export interface Kebutuhan {
  energi: number;
  protein: number;
  lemak: number;
  karbo: number;
}

export interface SurveiModel {
  id: number;
  usia: number;
  tinggi: number;
  ideal: number;
  hariLalu: number;
  berat: number;
  imt: number;
  gender: string;
  aktivitas: string;
  alergi: string;
  sayur: string;
  minuman: string;
  status: string;
  kesemutan: boolean;
  kulitKering: boolean;
  risikoAnemia: boolean;
  kebutuhan: Kebutuhan;
  createdAt: string;
}

export interface HasilSurvei {
  baru: SurveiModel;
  lama?: SurveiModel;
}

export interface Asupan {
  energi: number;
  protein: number;
  lemak: number;
  karbo: number;
}

export interface PakaiBaju {
  kode: string;
  posisi: string;
}

export interface BerandaModel {
  user: UserModel;
  survei: SurveiModel | null;
  perluSurvei: boolean;
  intervalSurvei: number;
  asupan: Asupan;
  latar: string[] | null;
  baju: PakaiBaju[];
}

export interface Olahraga {
  id: number;
  namaId: string;
  namaEn: string;
  ikon: string;
}

export interface Informasi {
  id: number;
  ikon: string;
  judulId: string;
  judulEn: string;
  isiId: string;
  isiEn: string;
  fakta: boolean;
}

export interface Quest {
  id: number;
  target: number;
  progres: number;
  hadiah: number;
  kode: string;
  judulId: string;
  judulEn: string;
  diklaim: boolean;
  manual: boolean;
}

export interface ItemToko {
  id: number;
  harga: number;
  jenis: string;
  kode: string;
  namaId: string;
  namaEn: string;
  warna: string;
  posisi: string;
  dimiliki: boolean;
  dipakai: boolean;
}

export interface Makanan {
  id: number;
  kategori: string;
  namaId: string;
  namaEn: string;
  ikon: string;
  foto: string;
  kalori: number;
  protein: number;
  lemak: number;
  karbo: number;
}

export interface CatatanMakan {
  jenis: string;
  menu: string;
  kalori: number;
  protein: number;
  lemak: number;
  karbo: number;
  items: { nama: string; gram: number; kalori: number }[];
}

export interface HasilMakan {
  kalori: number;
  koin: number;
  protein: number;
  lemak: number;
  karbo: number;
  peringatanAlergi: string[];
  items: { nama: string; gram: number; kalori: number }[];
}

export interface StreakStatus {
  aktif: boolean;
  hari: number;
  terbaik: number;
  sudahHariIni: boolean;
  bisaPulihkan: boolean;
  terakhir: string | null;
}

export interface LeaderboardEntry {
  peringkat: number;
  nama: string;
  namaKarakter: string;
  poin: number;
  saya: boolean;
}

export interface Leaderboard {
  data: LeaderboardEntry[];
  peringkatSaya: number;
  offline: boolean;
}

export interface JawabanSurvei {
  namaKarakter: string;
  usia: number;
  gender: string;
  tinggi: number;
  berat: number;
  aktivitas: string;
  alergi: string;
  kesemutan: boolean;
  kulitKering: boolean;
  sayur: string;
  minuman: string;
}

export type JenisMakan = 'sarapan' | 'berat' | 'camilan';

export interface PenulisInstan {
  id: number;
  nama: string;
  namaKarakter: string;
}

export interface GiziInstan {
  kalori: number;
  protein: number;
  lemak: number;
  karbo: number;
}

export interface ItemInstan {
  nama: string;
  gram: number;
  kalori: number;
}

export interface CeritaInstan {
  id: number | string;
  penulis: PenulisInstan;
  saya: boolean;
  foto: string;
  sumberFoto: 'url' | 'aset' | 'lokal';
  caption: string;
  gizi: GiziInstan;
  items: ItemInstan[];
  dibuat: string;
  suka: boolean;
  jumlahSuka: number;
  dilihat: number;
}

export type StatusTeman = 'teman' | 'menunggu' | 'masuk' | 'none' | 'saya';

export interface PenggunaSosial {
  id: number;
  nama: string;
  namaKarakter: string;
  email?: string;
  status?: StatusTeman;
}

export interface ObrolanRingkas {
  teman: PenggunaSosial;
  pesanTerakhir: string;
  waktu: string | null;
  belumDibaca: number;
}

export interface PesanObrolan {
  id: number | string;
  dariSaya: boolean;
  isi: string;
  waktu: string;
  instanId?: number | string | null;
}

export interface DataInstan {
  cerita: CeritaInstan[];
  teman: PenggunaSosial[];
  permintaan: PenggunaSosial[];
  obrolan: ObrolanRingkas[];
  mode: 'server' | 'lokal';
}

export interface RingkasanTeman {
  teman: PenggunaSosial[];
  permintaan: PenggunaSosial[];
  mode: 'server' | 'lokal';
}
