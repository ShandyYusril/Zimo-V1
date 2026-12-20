# Zimo React Native

Port React Native berbasis Expo untuk aplikasi Zimo. Project ini menargetkan Android dan iOS dari satu codebase dan tetap memakai backend PHP yang sama:

`https://apiaplikasi.jokiweb.com/fluttergamezimo`

## Menjalankan

```bash
npm install
npm start
```

Lalu pilih Android atau iOS dari Expo CLI. Untuk native build:

```bash
npm run android
npm run ios
```

Validasi TypeScript:

```bash
npm run typecheck
```

## Cakupan port

- Splash dan pilihan bahasa Indonesia/English dengan persistensi AsyncStorage.
- Login, register, pemulihan token, dan logout melalui endpoint PHP existing.
- Survei gizi 11 langkah, penyimpanan ke `survei/simpan.php`, hasil risiko anemia, dan hasil BMI.
- Beranda Zimo dengan metrik asupan, koin, pengingat survei, menu fitur, serta modal panel.
- Survei ulang dari beranda mempertahankan nama karakter lama.
- Aset karakter utama dipindahkan ke `assets/`.

Game interaktif dan panel data detail yang masih ada di Flutter dapat dipindahkan sebagai iterasi berikutnya di dalam modal/panel yang sudah disiapkan. Backend tidak perlu diubah untuk menjalankan port ini.

Kode Flutter/Dart lama diarsipkan di folder `_flutter_backup/` (di luar project ini) dan tidak dipakai lagi.
