import { pilihTeks } from '../i18n';
import type { ItemToko } from '../types';
import { ambil, post } from './api';
import { perbaruiUser } from './auth';

const parseItem = (json: any): ItemToko => ({
  id: Number(json.id),
  harga: Number(json.harga),
  jenis: json.jenis,
  kode: json.kode ?? '',
  namaId: json.nama_id ?? '',
  namaEn: json.nama_en ?? '',
  warna: json.warna ?? '',
  posisi: json.posisi ?? '',
  dimiliki: json.dimiliki === true,
  dipakai: json.dipakai === true,
});

export const namaItem = (i: ItemToko): string => pilihTeks(i.namaId, i.namaEn);

// jenis: 'latar' atau 'baju'
export const daftarToko = async (jenis: string): Promise<ItemToko[]> => {
  const hasil = await ambil(`toko/list.php?jenis=${jenis}`);
  return (hasil.data as any[]).map(parseItem);
};

// Return null kalau sukses, selain itu pesan error
export const beliItem = async (itemId: number): Promise<string | null> => {
  const hasil = await post('toko/beli.php', { item_id: itemId });
  if (hasil.success !== true) return String(hasil.message ?? 'Gagal membeli');
  perbaruiUser(hasil);
  return null;
};

export const pakaiItem = async (itemId: number, pakai: boolean): Promise<string | null> => {
  const hasil = await post('toko/pakai.php', { item_id: itemId, pakai });
  return hasil.success === true ? null : String(hasil.message ?? 'Gagal memakai item');
};
