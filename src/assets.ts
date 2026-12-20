import type { ImageSourcePropType } from 'react-native';

// Semua aset harus di-require statis agar dibundel Metro
export const GAMBAR = {
  zimo_normal: require('../assets/images/zimo_normal.png') as ImageSourcePropType,
  zimo_kaget: require('../assets/images/zimo_kaget.png') as ImageSourcePropType,
  zimo_lambai: require('../assets/images/zimo_lambai.png') as ImageSourcePropType,
  zimo_sedih: require('../assets/images/zimo_sedih.png') as ImageSourcePropType,
  zimo_semangat: require('../assets/images/zimo_semangat.png') as ImageSourcePropType,
  telur: require('../assets/images/telur.png') as ImageSourcePropType,
};

export type NamaGambar = keyof typeof GAMBAR;

export const gambarZimo = (nama: string): ImageSourcePropType =>
  (GAMBAR as Record<string, ImageSourcePropType>)[nama] ?? GAMBAR.zimo_normal;

export const FOTO_MAKANAN: Record<string, ImageSourcePropType> = {
  air: require('../assets/images/makanan/air.jpg'),
  apel: require('../assets/images/makanan/apel.jpg'),
  ayam: require('../assets/images/makanan/ayam.jpg'),
  bayam: require('../assets/images/makanan/bayam.jpg'),
  beri: require('../assets/images/makanan/beri.jpg'),
  biskuit: require('../assets/images/makanan/biskuit.jpg'),
  brokoli: require('../assets/images/makanan/brokoli.jpg'),
  coklat: require('../assets/images/makanan/coklat.jpg'),
  durian: require('../assets/images/makanan/durian.jpg'),
  jagung: require('../assets/images/makanan/jagung.jpg'),
  jeruk: require('../assets/images/makanan/jeruk.jpg'),
  jus_jeruk: require('../assets/images/makanan/jus_jeruk.jpg'),
  kacang_merah: require('../assets/images/makanan/kacang_merah.jpg'),
  kacang_tanah: require('../assets/images/makanan/kacang_tanah.jpg'),
  kangkung: require('../assets/images/makanan/kangkung.jpg'),
  kentang: require('../assets/images/makanan/kentang.jpg'),
  keripik: require('../assets/images/makanan/keripik.jpg'),
  kopi: require('../assets/images/makanan/kopi.jpg'),
  mangga: require('../assets/images/makanan/mangga.jpg'),
  melon: require('../assets/images/makanan/melon.jpg'),
  mie: require('../assets/images/makanan/mie.jpg'),
  nasi: require('../assets/images/makanan/nasi.jpg'),
  oatmeal: require('../assets/images/makanan/oatmeal.jpg'),
  pir: require('../assets/images/makanan/pir.jpg'),
  pisang: require('../assets/images/makanan/pisang.jpg'),
  roti: require('../assets/images/makanan/roti.jpg'),
  salmon: require('../assets/images/makanan/salmon.jpg'),
  sapi: require('../assets/images/makanan/sapi.jpg'),
  selada: require('../assets/images/makanan/selada.jpg'),
  semangka: require('../assets/images/makanan/semangka.jpg'),
  soda: require('../assets/images/makanan/soda.jpg'),
  susu: require('../assets/images/makanan/susu.jpg'),
  tahu: require('../assets/images/makanan/tahu.jpg'),
  teh: require('../assets/images/makanan/teh.jpg'),
  telur: require('../assets/images/makanan/telur.jpg'),
  tempe: require('../assets/images/makanan/tempe.jpg'),
  timun: require('../assets/images/makanan/timun.jpg'),
  tomat: require('../assets/images/makanan/tomat.jpg'),
  ubi: require('../assets/images/makanan/ubi.jpg'),
  udang: require('../assets/images/makanan/udang.jpg'),
  wortel: require('../assets/images/makanan/wortel.jpg'),
  yogurt: require('../assets/images/makanan/yogurt.jpg'),
};

export const VIDEO_TELUR = require('../assets/videos/pecah_telur.mp4');
