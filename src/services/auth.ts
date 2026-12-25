import { t } from '../i18n';
import type { UserModel } from '../types';
import { AppConfig, ambilToken, get, post, simpanToken } from './api';

export const parseUser = (json: any): UserModel => ({
  id: Number(json.id),
  nama: json.nama,
  email: json.email,
  namaKarakter: json.nama_karakter ?? '',
  koin: Number(json.koin),
  punyaPassword: json.punya_password ?? true,
  sudahSurvei: String(json.nama_karakter ?? '').length > 0,
});

export const authState: { user: UserModel | null } = { user: null };
const listener = new Set<() => void>();

export const langganAuth = (fn: () => void): (() => void) => {
  listener.add(fn);
  return () => listener.delete(fn);
};

const setUser = (u: UserModel | null): void => {
  authState.user = u;
  listener.forEach((fn) => fn());
};

export const setAuthUser = setUser;

export const sudahLogin = (): boolean => ambilToken() != null;

// Return null kalau sukses, selain itu pesan error
export const login = (email: string, password: string): Promise<string | null> =>
  masuk('auth/login.php', { email, password });

export const register = (nama: string, email: string, password: string): Promise<string | null> =>
  masuk('auth/register.php', { nama, email, password });

// Login Google di web: Google Identity Services dirender di komponen (lihat auth.tsx)
export type GoogleWeb = {
  accounts: {
    id: {
      initialize: (config: Record<string, any>) => void;
      renderButton: (element: any, opsi: Record<string, any>) => void;
    };
  };
};

let janjiGoogle: Promise<GoogleWeb> | null = null;

export const muatGoogleWeb = (): Promise<GoogleWeb> => {
  const w = globalThis as any;
  if (w.google?.accounts?.id) return Promise.resolve(w.google as GoogleWeb);
  if (janjiGoogle != null) return janjiGoogle;
  janjiGoogle = new Promise<GoogleWeb>((resolve, reject) => {
    const d = w.document;
    if (d == null) return reject(new Error('Bukan browser'));
    const s = d.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => {
      if (w.google?.accounts?.id) resolve(w.google as GoogleWeb);
      else reject(new Error('Google Identity Services gagal dimuat'));
    };
    s.onerror = () => {
      janjiGoogle = null;
      reject(new Error('Google Identity Services gagal dimuat'));
    };
    d.head.appendChild(s);
  });
  return janjiGoogle;
};

export const loginGoogleToken = (idToken: string): Promise<string | null> =>
  masuk('auth/google.php', { id_token: idToken });

// Login Google native: ambil id_token dari akun Google, backend yang memverifikasi
export const loginGoogle = async (): Promise<string | null> => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('@react-native-google-signin/google-signin');
    const GoogleSignin = mod.GoogleSignin;
    GoogleSignin.configure({ webClientId: AppConfig.googleClientId });
    const res: any = await GoogleSignin.signIn();
    if (res?.type === 'cancelled') return '';
    const idToken: string | null =
      res?.data?.idToken ?? res?.data?.authentication?.idToken ?? res?.idToken ?? null;
    if (!idToken) return t('google_gagal');
    return masuk('auth/google.php', { id_token: idToken });
  } catch (e: any) {
    const kode = String(e?.code ?? '');
    if (/cancel|CANCEL/i.test(kode)) return '';
    return t('google_gagal');
  }
};

const masuk = async (path: string, body: Record<string, any>): Promise<string | null> => {
  const hasil = await post(path, body);
  if (hasil.success !== true) return String(hasil.message ?? 'Terjadi kesalahan');
  await simpanToken(hasil.token);
  setUser(parseUser(hasil.user));
  return null;
};

// Token dibaca lebih dulu lewat muatToken.
// Cek token tersimpan: token ditolak server (401) = hapus, server mati = tetap dianggap login
export const pulihkanSesi = async (): Promise<void> => {
  if (!sudahLogin()) return;
  const hasil = await get('auth/me.php');
  if (hasil.success === true) {
    setUser(parseUser(hasil.user));
  } else if (hasil.status === 401) {
    await simpanToken(null);
  }
};

// Return null kalau sukses, selain itu pesan error. Field yang tidak diisi tidak diubah.
// Password diganti hanya kalau passwordBaru diisi (passwordLama wajib untuk akun yang sudah punya password)
export const ubahProfil = async (opsi: {
  nama?: string;
  email?: string;
  namaKarakter?: string;
  passwordLama?: string;
  passwordBaru?: string;
}): Promise<string | null> => {
  const body: Record<string, any> = {
    password_lama: opsi.passwordLama ?? '',
    password_baru: opsi.passwordBaru ?? '',
  };
  if (opsi.nama !== undefined) body.nama = opsi.nama;
  if (opsi.email !== undefined) body.email = opsi.email;
  if (opsi.namaKarakter !== undefined) body.nama_karakter = opsi.namaKarakter;
  const hasil = await post('auth/profil.php', body);
  if (hasil.success !== true) return String(hasil.message ?? 'Terjadi kesalahan');
  setUser(parseUser(hasil.user));
  return null;
};

// Perbarui data user (mis. koin) dari respon API yang mengembalikan 'user'
export const perbaruiUser = (hasil: Record<string, any>): void => {
  if (hasil.user != null) setUser(parseUser(hasil.user));
};

export const logout = async (): Promise<void> => {
  setUser(null);
  await simpanToken(null);
};
