import AsyncStorage from '@react-native-async-storage/async-storage';

export const AppConfig = {
  baseUrl: 'https://apiaplikasi.jokiweb.com/fluttergamezimo',
  googleClientId: '474607458985-lu1pjm32e0fnm3tgce25voe53gs8t5vb.apps.googleusercontent.com',
  kunciToken: 'token',
  kunciBahasa: 'bahasa',
  batasWaktuRequest: 10000,
};

export type Hasil = Record<string, any>;

let token: string | null = null;

export const ambilToken = (): string | null => token;

export const muatToken = async (): Promise<void> => {
  token = await AsyncStorage.getItem(AppConfig.kunciToken);
};

export const simpanToken = async (nilai: string | null | undefined): Promise<void> => {
  token = nilai ?? null;
  if (nilai == null) await AsyncStorage.removeItem(AppConfig.kunciToken);
  else await AsyncStorage.setItem(AppConfig.kunciToken, nilai);
};

const kirim = async (
  method: 'GET' | 'POST',
  path: string,
  body?: Record<string, any>,
  batasWaktu: number = AppConfig.batasWaktuRequest,
): Promise<Hasil> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), batasWaktu);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token != null) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${AppConfig.baseUrl}/${path}`, {
      method,
      headers,
      body: body != null ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const teks = await res.text();
    const hasil = JSON.parse(teks) as Hasil;
    hasil.status = res.status;
    return hasil;
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      return { success: false, status: 0, message: 'Server tidak merespon, coba lagi' };
    }
    if (e instanceof SyntaxError) {
      return {
        success: false,
        status: 0,
        message: `Respon server bukan JSON, cek error PHP di ${AppConfig.baseUrl}/${path}`,
      };
    }
    return {
      success: false,
      status: 0,
      message: `Tidak bisa terhubung ke ${AppConfig.baseUrl}\n(${e})`,
    };
  } finally {
    clearTimeout(timer);
  }
};

export const get = (path: string): Promise<Hasil> => kirim('GET', path);

export const post = (path: string, body: Record<string, any>, batasWaktu?: number): Promise<Hasil> =>
  kirim('POST', path, body, batasWaktu);

// Untuk data yang ditampilkan: gagal = lempar Error berisi pesan (ditangkap MuatData)
export const ambil = async (path: string): Promise<Hasil> => {
  const hasil = await get(path);
  if (hasil.success !== true) throw new Error(String(hasil.message ?? 'Gagal memuat data'));
  return hasil;
};
