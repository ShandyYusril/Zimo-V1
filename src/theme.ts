import type { TextStyle } from 'react-native';

export const W = {
  hijau: '#8BAE36',
  hijauTua: '#6B8A24',
  limau: '#C6E37F',
  krem: '#FEFBEC',
  biru: '#24A5C3',
  kuning: '#FFE600',
  emas: '#F4C91C',
  merah: '#F2444A',
  merahTua: '#B43131',
  oranye: '#F5820D',
  pink: '#F29CC0',
  abu: '#C2C2C2',
  abuTua: '#7A7A7A',
  panelImt: '#E3D37F',
  teks: '#111111',
  // Warna Material 3 hasil ColorScheme.fromSeed(seedColor: hijau)
  m3Primary: '#4E6A1E',
  m3Dialog: '#E9E8DF',
  m3Teks: '#1A1C18',
  m3Snack: '#2F312B',
} as const;

export type WarnaNama = keyof typeof W;

export const FONT = {
  reg: 'Poppins-Regular',
  med: 'Poppins-Medium',
  semi: 'Poppins-SemiBold',
  bold: 'Poppins-Bold',
  judul: 'LilitaOne-Regular',
} as const;

export const hex = (kode: string): string => {
  const bersih = kode.replace('#', '');
  return `#${bersih}`;
};

export const statusColor = (status: string): string => {
  switch (status) {
    case 'kurus':
      return W.biru;
    case 'normal':
      return W.hijau;
    case 'berlebih':
      return '#E59A12';
    default:
      return W.merahTua;
  }
};

// Judul tebal bergaya game (Lilita One)
export const judul = (ukuran: number, warna: string = W.hijauTua): TextStyle => ({
  fontFamily: FONT.judul,
  fontSize: ukuran,
  color: warna,
  lineHeight: ukuran * 1.15,
});

// Font Poppins sesuai fontWeight
export const fontFamilyForWeight = (weight?: string | number): string => {
  const w = String(weight ?? '400');
  if (w === '500') return FONT.med;
  if (w === '600') return FONT.semi;
  if (w === '700' || w === '800' || w === '900' || w === 'bold') return FONT.bold;
  return FONT.reg;
};

// 20000 -> "20.000"
export const formatKoin = (nilai: number): string =>
  nilai.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export const delay = (ms: number): Promise<void> => new Promise((res) => setTimeout(res, ms));
