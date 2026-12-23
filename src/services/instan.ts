import AsyncStorage from '@react-native-async-storage/async-storage';

import { pilihTeks } from '../i18n';
import type {
  CeritaInstan,
  DataInstan,
  GiziInstan,
  ItemInstan,
  Makanan,
  ObrolanRingkas,
  PenggunaSosial,
  PesanObrolan,
  RingkasanTeman,
  StatusTeman,
} from '../types';
import { AppConfig, get, post } from './api';
import { authState } from './auth';
import { daftarMakanan } from './beranda';

// Mode server dipakai kalau endpoint instan sudah terpasang. Kalau server masih
// lama (404 / belum ada folder instan), aplikasi memakai data demo lokal supaya
// layar Instan tetap bisa dipakai dan dicoba.
let modeSosial: 'server' | 'lokal' | null = null;

const urlFoto = (foto: string): string =>
  /^https?:\/\//i.test(foto) ? foto : `${AppConfig.baseUrl}/${foto.replace(/^\/+/, '')}`;

const parsePengguna = (json: any): PenggunaSosial => ({
  id: Number(json?.id ?? 0),
  nama: String(json?.nama ?? ''),
  namaKarakter: String(json?.namaKarakter ?? json?.nama_karakter ?? ''),
  email: json?.email != null ? String(json.email) : undefined,
  status: json?.status as StatusTeman | undefined,
});

export const parseCerita = (json: any): CeritaInstan => ({
  id: typeof json.id === 'number' ? json.id : String(json.id ?? ''),
  penulis: {
    id: Number(json.penulis?.id ?? 0),
    nama: String(json.penulis?.nama ?? ''),
    namaKarakter: String(json.penulis?.namaKarakter ?? json.penulis?.nama_karakter ?? ''),
  },
  saya: json.saya === true,
  foto: urlFoto(String(json.foto ?? '')),
  sumberFoto: 'url',
  caption: String(json.caption ?? ''),
  gizi: {
    kalori: Number(json.gizi?.kalori ?? 0),
    protein: Number(json.gizi?.protein ?? 0),
    lemak: Number(json.gizi?.lemak ?? 0),
    karbo: Number(json.gizi?.karbo ?? 0),
  },
  items: (Array.isArray(json.items) ? json.items : []).map((it: any) => ({
    nama: String(it.nama ?? ''),
    gram: Number(it.gram ?? 0),
    kalori: Number(it.kalori ?? 0),
  })),
  dibuat: String(json.dibuat ?? new Date().toISOString()),
  suka: json.suka === true,
  jumlahSuka: Number(json.jumlahSuka ?? 0),
  dilihat: Number(json.dilihat ?? 0),
});

const parsePesan = (json: any): PesanObrolan => ({
  id: typeof json.id === 'number' ? json.id : String(json.id ?? ''),
  dariSaya: json.dariSaya === true,
  isi: String(json.isi ?? ''),
  waktu: String(json.waktu ?? new Date().toISOString()),
  instanId: json.instanId != null ? json.instanId : null,
});

const parseDataServer = (hasil: any): DataInstan => ({
  cerita: (Array.isArray(hasil.cerita) ? hasil.cerita : []).map(parseCerita),
  teman: (Array.isArray(hasil.teman) ? hasil.teman : []).map(parsePengguna),
  permintaan: (Array.isArray(hasil.permintaan) ? hasil.permintaan : []).map(parsePengguna),
  obrolan: (Array.isArray(hasil.obrolan) ? hasil.obrolan : []).map((o: any): ObrolanRingkas => ({
    teman: parsePengguna(o.teman),
    pesanTerakhir: String(o.pesanTerakhir ?? ''),
    waktu: o.waktu != null ? String(o.waktu) : null,
    belumDibaca: Number(o.belumDibaca ?? 0),
  })),
  mode: 'server',
});

// ---------- Data demo lokal (fallback saat backend belum diupload) ----------

const PROFIL_DEMO: Record<number, { nama: string; namaKarakter: string; email: string }> = {
  9001: { nama: 'Dinda Larasati', namaKarakter: 'Dinda', email: 'dinda@contoh.id' },
  9002: { nama: 'Raka Pratama', namaKarakter: 'Raka', email: 'raka@contoh.id' },
  9003: { nama: 'Nadia Putri', namaKarakter: 'Nadia', email: 'nadia@contoh.id' },
  9004: { nama: 'Bagas Saputra', namaKarakter: 'Bagas', email: 'bagas@contoh.id' },
  9005: { nama: 'Salsa Maharani', namaKarakter: 'Salsa', email: 'salsa@contoh.id' },
  9006: { nama: 'Yoga Pratama', namaKarakter: 'Yoga', email: 'yoga@contoh.id' },
  9007: { nama: 'Citra Anggraini', namaKarakter: 'Citra', email: 'citra@contoh.id' },
  9008: { nama: 'Fajar Nugroho', namaKarakter: 'Fajar', email: 'fajar@contoh.id' },
  9009: { nama: 'Intan Permata', namaKarakter: 'Intan', email: 'intan@contoh.id' },
};
const ID_TEMAN_AWAL = [9001, 9002, 9003, 9004, 9005];
const ID_PERMINTAAN_AWAL = [9006];
const KUNCI_LOKAL = 'instan_lokal_v2';

interface StateLokal {
  ceritaSaya: CeritaInstan[];
  chat: Record<string, PesanObrolan[]>;
  baca: Record<string, boolean>;
  suka: Record<string, boolean>;
  temanIds: number[];
  permintaanIds: number[];
}

let stateLokal: StateLokal | null = null;

const penggunaDemo = (id: number): PenggunaSosial => {
  const p = PROFIL_DEMO[id] ?? { nama: `Pengguna ${id}`, namaKarakter: `Zimo ${id}`, email: '' };
  return { id, nama: p.nama, namaKarakter: p.namaKarakter, email: p.email };
};

const waktuLalu = (jam: number): string => new Date(Date.now() - jam * 3600000).toISOString();

const seedChat = (): Record<string, PesanObrolan[]> => ({
  '9001': [
    {
      id: 'demo-pesan-1',
      dariSaya: false,
      isi: pilihTeks(
        'Ayam bakarku empuk banget hari ini. Kamu makan apa?',
        'My grilled chicken turned out so tender today. What did you eat?',
      ),
      waktu: waktuLalu(0.6),
    },
  ],
  '9002': [
    {
      id: 'demo-pesan-2',
      dariSaya: false,
      isi: pilihTeks(
        'Jus jeruk tanpa gula itu beneran seger. Coba deh!',
        'That orange juice with no sugar is so refreshing. Try it!',
      ),
      waktu: waktuLalu(2.1),
    },
  ],
  '9003': [
    {
      id: 'demo-pesan-3',
      dariSaya: false,
      isi: pilihTeks(
        'Salmon + brokoli worth it banget buat makan malam.',
        'Salmon + broccoli is so worth it for dinner.',
      ),
      waktu: waktuLalu(3.4),
    },
  ],
  '9004': [
    {
      id: 'demo-pesan-4',
      dariSaya: false,
      isi: pilihTeks(
        'Pisang emang penyelamat pas deadline tugas.',
        'Bananas really save me during assignment deadlines.',
      ),
      waktu: waktuLalu(5.2),
    },
  ],
  '9005': [
    {
      id: 'demo-pesan-5',
      dariSaya: false,
      isi: pilihTeks(
        'Segelas susu anget sebelum tidur, enak juga ternyata.',
        'A warm glass of milk before bed is actually nice.',
      ),
      waktu: waktuLalu(7.5),
    },
  ],
});

const stateAwal = (): StateLokal => ({
  ceritaSaya: [],
  chat: seedChat(),
  baca: { '9002': true, '9003': true, '9004': true, '9005': true },
  suka: {},
  temanIds: [...ID_TEMAN_AWAL],
  permintaanIds: [...ID_PERMINTAAN_AWAL],
});

const muatStateLokal = async (): Promise<StateLokal> => {
  if (stateLokal != null) return stateLokal;
  try {
    const mentah = await AsyncStorage.getItem(KUNCI_LOKAL);
    if (mentah != null) {
      const p = JSON.parse(mentah);
      stateLokal = {
        ceritaSaya: Array.isArray(p.ceritaSaya) ? p.ceritaSaya : [],
        chat: p.chat && typeof p.chat === 'object' ? p.chat : seedChat(),
        baca: p.baca && typeof p.baca === 'object' ? p.baca : {},
        suka: p.suka && typeof p.suka === 'object' ? p.suka : {},
        temanIds: Array.isArray(p.temanIds) ? p.temanIds.map(Number) : [...ID_TEMAN_AWAL],
        permintaanIds: Array.isArray(p.permintaanIds) ? p.permintaanIds.map(Number) : [...ID_PERMINTAAN_AWAL],
      };
    }
  } catch {
    // pakai state awal
  }
  if (stateLokal == null) stateLokal = stateAwal();
  return stateLokal;
};

const simpanStateLokal = async (): Promise<void> => {
  if (stateLokal == null) return;
  try {
    await AsyncStorage.setItem(KUNCI_LOKAL, JSON.stringify(stateLokal));
  } catch {
    // abaikan kegagalan penyimpanan lokal
  }
};

const demoSukaAwal: Record<string, number> = {
  'demo-dinda': 14,
  'demo-raka': 9,
  'demo-nadia': 21,
  'demo-bagas': 7,
  'demo-salsa': 11,
};

const demoCeritaLokal = (state: StateLokal): CeritaInstan[] => {
  const buat = (
    id: string,
    temanId: number,
    aset: string,
    jam: number,
    captionId: string,
    captionEn: string,
    items: ItemInstan[],
    gizi: GiziInstan,
    dilihat: number,
  ): CeritaInstan => {
    const suka = state.suka[id] === true;
    return {
      id,
      penulis: penggunaDemo(temanId),
      saya: false,
      foto: aset,
      sumberFoto: 'aset',
      caption: pilihTeks(captionId, captionEn),
      items,
      gizi,
      dibuat: waktuLalu(jam),
      suka,
      jumlahSuka: (demoSukaAwal[id] ?? 0) + (suka ? 1 : 0),
      dilihat,
    };
  };
  return [
    buat(
      'demo-dinda',
      9001,
      'ayam',
      0.8,
      'Siang ini masak ayam bakar sendiri, temaninya timun biar seger. Simpel tapi nagih!',
      'Made grilled chicken for lunch today with cucumber on the side. Simple but so good!',
      [
        { nama: 'Daging Ayam', gram: 150, kalori: 248 },
        { nama: 'Timun', gram: 50, kalori: 8 },
      ],
      { kalori: 255, protein: 46.9, lemak: 5.5, karbo: 1.8 },
      32,
    ),
    buat(
      'demo-raka',
      9002,
      'jus_jeruk',
      2.2,
      'Selesai lari pagi, nyeruput jus jeruk 250 ml. Bukan yang pakai gula tambahan ya.',
      'Post morning run, sipping 250 ml orange juice. No added sugar in this one.',
      [{ nama: 'Jus Jeruk', gram: 250, kalori: 113 }],
      { kalori: 113, protein: 1.8, lemak: 0.5, karbo: 25 },
      19,
    ),
    buat(
      'demo-nadia',
      9003,
      'salmon',
      3.6,
      'Salmon panggang + brokoli, menu favorit buat recharge energi akhir pekan.',
      'Grilled salmon + broccoli, my favourite weekend recharge meal.',
      [
        { nama: 'Ikan Salmon', gram: 120, kalori: 250 },
        { nama: 'Brokoli', gram: 80, kalori: 27 },
      ],
      { kalori: 277, protein: 26.2, lemak: 15.9, karbo: 5.6 },
      41,
    ),
    buat(
      'demo-bagas',
      9004,
      'pisang',
      5.3,
      'Pisang buat teman belajar semalaman. Simpel, kenyang, gak bikin ngantuk.',
      'Bananas for an all-nighter study session. Simple, filling, no food coma.',
      [{ nama: 'Pisang', gram: 150, kalori: 134 }],
      { kalori: 134, protein: 1.7, lemak: 0.5, karbo: 34.5 },
      16,
    ),
    buat(
      'demo-salsa',
      9005,
      'susu',
      7.6,
      'Segelas susu anget sebelum tidur. Yang intoleransi laktosa, jangan ditiru ya.',
      'A warm glass of milk before bed. Skip this if you are lactose intolerant.',
      [{ nama: 'Susu', gram: 200, kalori: 122 }],
      { kalori: 122, protein: 6.4, lemak: 6.6, karbo: 9.6 },
      12,
    ),
  ];
};

const buatObrolanLokal = (state: StateLokal): ObrolanRingkas[] =>
  state.temanIds
    .map((id) => {
      const pesan = state.chat[String(id)] ?? [];
      const akhir = pesan[pesan.length - 1];
      const belum = state.baca[String(id)] ? 0 : pesan.filter((p) => !p.dariSaya).length;
      return {
        teman: { ...penggunaDemo(id), status: 'teman' as StatusTeman },
        pesanTerakhir: akhir?.isi ?? '',
        waktu: akhir?.waktu ?? null,
        belumDibaca: belum,
      };
    })
    .sort((a, b) => {
      const wa = a.waktu ? Date.parse(a.waktu) : 0;
      const wb = b.waktu ? Date.parse(b.waktu) : 0;
      return wb - wa;
    });

const ambilDataLokal = async (): Promise<DataInstan> => {
  const state = await muatStateLokal();
  const userId = authState.user?.id ?? 0;
  const ceritaSaya = state.ceritaSaya.filter((c) => {
    const umur = Date.now() - Date.parse(c.dibuat);
    return umur >= 0 && umur < 24 * 3600000;
  });
  const ceritaTeman = demoCeritaLokal(state).filter((c) => state.temanIds.includes(c.penulis.id));
  const permintaan = state.permintaanIds.map((id) => ({ ...penggunaDemo(id), status: 'masuk' as StatusTeman }));
  return {
    cerita: [...ceritaSaya, ...ceritaTeman],
    teman: state.temanIds.map((id) => ({ ...penggunaDemo(id), status: 'teman' as StatusTeman })),
    permintaan,
    obrolan: buatObrolanLokal(state),
    mode: 'lokal',
  };
};

const pastikanMode = async (): Promise<'server' | 'lokal'> => {
  if (modeSosial != null) return modeSosial;
  const hasil = await get('instan/beranda.php');
  if (hasil.success === true && Array.isArray(hasil.cerita)) {
    modeSosial = 'server';
  } else {
    modeSosial = 'lokal';
  }
  return modeSosial;
};

// ---------- API publik ----------

export const ambilInstan = async (): Promise<DataInstan> => {
  if (modeSosial === 'lokal') return ambilDataLokal();
  const hasil = await get('instan/beranda.php');
  if (hasil.success === true && Array.isArray(hasil.cerita)) {
    modeSosial = 'server';
    return parseDataServer(hasil);
  }
  if (modeSosial === 'server') {
    throw new Error(String(hasil.message ?? pilihTeks('Gagal memuat Instan', 'Failed to load Instan')));
  }
  if (hasil.status === 401) {
    throw new Error(String(hasil.message ?? pilihTeks('Sesi habis, silakan login ulang', 'Session expired, please sign in again')));
  }
  modeSosial = 'lokal';
  return ambilDataLokal();
};

export const hitungGiziItems = (
  items: { nama: string; gram: number }[],
  makanan: Makanan[],
): { items: ItemInstan[]; gizi: GiziInstan } => {
  const hasilItems: ItemInstan[] = [];
  let protein = 0;
  let lemak = 0;
  let karbo = 0;
  for (const it of items) {
    const nama = it.nama.trim();
    const gram = Math.max(1, Math.round(it.gram));
    if (nama === '') continue;
    const m = makanan.find(
      (x) => x.namaId.toLowerCase() === nama.toLowerCase() || x.namaEn.toLowerCase() === nama.toLowerCase(),
    );
    const f = gram / 100;
    const kaloriItem = Math.round((m?.kalori ?? 120) * f);
    hasilItems.push({ nama, gram, kalori: kaloriItem });
    protein += (m?.protein ?? 4) * f;
    lemak += (m?.lemak ?? 4) * f;
    karbo += (m?.karbo ?? 16) * f;
  }
  const bulat = (n: number) => Math.round(n * 10) / 10;
  return {
    items: hasilItems,
    gizi: {
      kalori: hasilItems.reduce((n, it) => n + it.kalori, 0),
      protein: bulat(protein),
      lemak: bulat(lemak),
      karbo: bulat(karbo),
    },
  };
};

export interface InputUnggahInstan {
  fotoUri: string;
  base64?: string | null;
  caption: string;
  items: { nama: string; gram: number }[];
}

export const unggahInstan = async (input: InputUnggahInstan): Promise<CeritaInstan> => {
  const m = await pastikanMode();
  const bersih = input.items
    .map((i) => ({ nama: i.nama.trim(), gram: Math.round(i.gram) }))
    .filter((i) => i.nama !== '' && i.gram > 0)
    .slice(0, 8);
  if (bersih.length === 0) {
    throw new Error(pilihTeks('Instan hanya bisa berisi makanan atau minuman', 'Instan can only contain food or drinks'));
  }
  if (m === 'server') {
    if (input.base64 == null || input.base64 === '') {
      throw new Error(pilihTeks('Foto belum siap, coba pilih ulang', 'Photo not ready, please pick it again'));
    }
    const hasil = await post('instan/unggah.php', {
      foto: input.base64,
      caption: input.caption.trim(),
      items: bersih,
    }, 30000);
    if (hasil.success !== true || hasil.instan == null) {
      throw new Error(String(hasil.message ?? pilihTeks('Gagal mengunggah instan', 'Failed to upload instan')));
    }
    return parseCerita(hasil.instan);
  }

  const state = await muatStateLokal();
  const makanan = await daftarMakanan().catch(() => [] as Makanan[]);
  const { items, gizi } = hitungGiziItems(bersih, makanan);
  if (items.length === 0) {
    throw new Error(pilihTeks('Makanan atau minuman tidak dikenali', 'Food or drink not recognised'));
  }
  const user = authState.user;
  const cerita: CeritaInstan = {
    id: `lokal-${Date.now()}`,
    penulis: {
      id: user?.id ?? 0,
      nama: user?.nama ?? '',
      namaKarakter: user?.namaKarakter || user?.nama || '',
    },
    saya: true,
    foto: input.fotoUri,
    sumberFoto: 'lokal',
    caption: input.caption.trim() || items[0].nama,
    gizi,
    items,
    dibuat: new Date().toISOString(),
    suka: false,
    jumlahSuka: 0,
    dilihat: 0,
  };
  state.ceritaSaya = [cerita, ...state.ceritaSaya].slice(0, 30);
  await simpanStateLokal();
  return cerita;
};

export const sukaInstan = async (cerita: CeritaInstan): Promise<{ suka: boolean; jumlah: number }> => {
  if (modeSosial === 'server') {
    const hasil = await post('instan/suka.php', { id: cerita.id });
    if (hasil.success !== true) {
      throw new Error(String(hasil.message ?? pilihTeks('Gagal menyukai instan', 'Failed to like instan')));
    }
    return { suka: hasil.suka === true, jumlah: Number(hasil.jumlah ?? 0) };
  }
  const state = await muatStateLokal();
  const key = String(cerita.id);
  const baru = state.suka[key] !== true;
  if (baru) state.suka[key] = true;
  else delete state.suka[key];
  await simpanStateLokal();
  const dasar = cerita.jumlahSuka - (cerita.suka ? 1 : 0);
  return { suka: baru, jumlah: dasar + (baru ? 1 : 0) };
};

export const tandaiDilihat = async (cerita: CeritaInstan): Promise<void> => {
  if (modeSosial !== 'server' || cerita.saya) return;
  await post('instan/dilihat.php', { id: cerita.id });
};

export const hapusInstan = async (id: number | string): Promise<void> => {
  if (modeSosial === 'server') {
    const hasil = await post('instan/hapus.php', { id });
    if (hasil.success !== true) {
      throw new Error(String(hasil.message ?? pilihTeks('Gagal menghapus instan', 'Failed to delete instan')));
    }
    return;
  }
  const state = await muatStateLokal();
  state.ceritaSaya = state.ceritaSaya.filter((c) => String(c.id) !== String(id));
  await simpanStateLokal();
};

export const ambilTeman = async (): Promise<RingkasanTeman> => {
  const m = await pastikanMode();
  if (m === 'server') {
    const hasil = await get('teman/daftar.php');
    if (hasil.success !== true) {
      throw new Error(String(hasil.message ?? pilihTeks('Gagal memuat teman', 'Failed to load friends')));
    }
    return {
      teman: (Array.isArray(hasil.teman) ? hasil.teman : []).map(parsePengguna),
      permintaan: (Array.isArray(hasil.permintaan) ? hasil.permintaan : []).map(parsePengguna),
      mode: 'server',
    };
  }
  const state = await muatStateLokal();
  return {
    teman: state.temanIds.map((id) => ({ ...penggunaDemo(id), status: 'teman' as StatusTeman })),
    permintaan: state.permintaanIds.map((id) => ({ ...penggunaDemo(id), status: 'masuk' as StatusTeman })),
    mode: 'lokal',
  };
};

export const cariPengguna = async (kueri: string): Promise<PenggunaSosial[]> => {
  const q = kueri.trim();
  if (q === '') return [];
  const m = await pastikanMode();
  if (m === 'server') {
    const hasil = await get(`teman/cari.php?q=${encodeURIComponent(q)}`);
    if (hasil.success !== true) {
      throw new Error(String(hasil.message ?? pilihTeks('Gagal mencari pengguna', 'Failed to search users')));
    }
    return (Array.isArray(hasil.data) ? hasil.data : []).map(parsePengguna);
  }
  const state = await muatStateLokal();
  const kunci = q.toLowerCase();
  const semuaId = Array.from(new Set([...Object.keys(PROFIL_DEMO).map(Number), ...state.temanIds, ...state.permintaanIds]));
  return semuaId
    .map((id) => penggunaDemo(id))
    .filter((u) => `${u.nama} ${u.namaKarakter} ${u.email ?? ''}`.toLowerCase().includes(kunci))
    .slice(0, 20)
    .map((u) => {
      let status: StatusTeman = 'none';
      if (state.temanIds.includes(u.id)) status = 'teman';
      else if (state.permintaanIds.includes(u.id)) status = 'masuk';
      return { ...u, status };
    });
};

export const mintaTeman = async (temanId: number): Promise<StatusTeman> => {
  const m = await pastikanMode();
  if (m === 'server') {
    const hasil = await post('teman/minta.php', { teman_id: temanId });
    if (hasil.success !== true) {
      throw new Error(String(hasil.message ?? pilihTeks('Gagal mengirim permintaan', 'Failed to send request')));
    }
    return (hasil.status as StatusTeman) ?? 'menunggu';
  }
  const state = await muatStateLokal();
  if (state.temanIds.includes(temanId)) return 'teman';
  state.permintaanIds = state.permintaanIds.filter((id) => id !== temanId);
  state.temanIds.push(temanId);
  if (!state.chat[String(temanId)]) state.chat[String(temanId)] = [];
  await simpanStateLokal();
  return 'teman';
};

export const jawabPermintaan = async (temanId: number, terima: boolean): Promise<void> => {
  const m = await pastikanMode();
  if (m === 'server') {
    const hasil = await post('teman/jawab.php', { teman_id: temanId, terima });
    if (hasil.success !== true) {
      throw new Error(String(hasil.message ?? pilihTeks('Gagal menjawab permintaan', 'Failed to answer request')));
    }
    return;
  }
  const state = await muatStateLokal();
  state.permintaanIds = state.permintaanIds.filter((id) => id !== temanId);
  if (terima && !state.temanIds.includes(temanId)) {
    state.temanIds.push(temanId);
    if (!state.chat[String(temanId)]) state.chat[String(temanId)] = [];
  }
  await simpanStateLokal();
};

export const ambilPesan = async (temanId: number): Promise<PesanObrolan[]> => {
  const m = await pastikanMode();
  if (m === 'server') {
    const hasil = await post('obrolan/pesan.php', { teman_id: temanId });
    if (hasil.success !== true) {
      throw new Error(String(hasil.message ?? pilihTeks('Gagal memuat obrolan', 'Failed to load chat')));
    }
    return (Array.isArray(hasil.pesan) ? hasil.pesan : []).map(parsePesan);
  }
  const state = await muatStateLokal();
  state.baca[String(temanId)] = true;
  await simpanStateLokal();
  return [...(state.chat[String(temanId)] ?? [])];
};

export const kirimPesan = async (
  temanId: number,
  isi: string,
  instanId?: number | string | null,
): Promise<PesanObrolan> => {
  const teks = isi.trim();
  if (teks === '') throw new Error(pilihTeks('Pesan tidak boleh kosong', 'Message cannot be empty'));
  const m = await pastikanMode();
  if (m === 'server') {
    const hasil = await post('obrolan/kirim.php', { teman_id: temanId, isi: teks, instan_id: instanId ?? undefined });
    if (hasil.success !== true || hasil.pesan == null) {
      throw new Error(String(hasil.message ?? pilihTeks('Gagal mengirim pesan', 'Failed to send message')));
    }
    return parsePesan(hasil.pesan);
  }
  const state = await muatStateLokal();
  const pesan: PesanObrolan = {
    id: `lokal-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    dariSaya: true,
    isi: teks,
    waktu: new Date().toISOString(),
    instanId: instanId ?? null,
  };
  const key = String(temanId);
  state.chat[key] = [...(state.chat[key] ?? []), pesan];
  state.baca[key] = true;
  await simpanStateLokal();
  return pesan;
};
