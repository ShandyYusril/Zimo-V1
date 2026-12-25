import { daftarInformasi, daftarOlahraga, daftarQuest } from './aktivitas';
import { daftarMakanan } from './beranda';
import { segarkan, umurCache } from './cache';
import { ambilStreak, leaderboard } from './gamifikasi';
import { riwayatSurvei } from './survei';
import { daftarToko } from './toko';

const MENIT = 60 * 1000;
// Katalog yang jarang berubah tidak perlu diminta ulang setiap kali dibuka
export const SEHARI = 24 * 60 * MENIT;

const DAFTAR: [string, () => Promise<any>, number][] = [
  ['makanan', daftarMakanan, SEHARI],
  ['quest', daftarQuest, 5 * MENIT],
  ['toko_baju', () => daftarToko('baju'), 5 * MENIT],
  ['toko_latar', () => daftarToko('latar'), 5 * MENIT],
  ['streak', ambilStreak, 5 * MENIT],
  ['leaderboard', leaderboard, 5 * MENIT],
  ['olahraga', daftarOlahraga, SEHARI],
  ['informasi', daftarInformasi, SEHARI],
  ['riwayat_survei', riwayatSurvei, 5 * MENIT],
];

// Isi fitur diambil di belakang layar setelah beranda tampil, dua sekaligus supaya server tidak diserbu
export const praMuat = async (): Promise<void> => {
  const antre = DAFTAR.filter(([kunci, , segar]) => umurCache(kunci) > segar);
  const jalur = async () => {
    for (let tugas = antre.shift(); tugas != null; tugas = antre.shift()) {
      await segarkan(tugas[0], tugas[1]).catch(() => {});
    }
  };
  await Promise.all([jalur(), jalur()]);
};
