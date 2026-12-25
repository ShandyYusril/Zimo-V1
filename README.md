# Zimo React Native

Aplikasi Zimo berbasis Expo (React Native) untuk Android, iOS, dan web dari satu codebase. Backend-nya PHP, ada di folder `../backend`, dan alamatnya diatur di `src/services/api.ts`:

`https://zimo-api.vercel.app`

## Menjalankan

```bash
npm install
npm start
```

Lalu pilih Android, iOS, atau web dari Expo CLI. Untuk native build:

```bash
npm run android
npm run ios
```

Zimo 3D memakai `expo-gl`, yaitu modul native. Kalau memakai development build, build ulang aplikasinya sekali setelah `npm install`.

Validasi TypeScript dan build web:

```bash
npm run typecheck
npm run build
```

## Isi aplikasi

- Splash, pilihan bahasa Indonesia/English, login email dan Google, register.
- Survei gizi 11 langkah, hasil risiko anemia, dan hasil IMT.
- Beranda dengan Zimo 3D (`src/zimo3d/`; bentuk badannya di `skrip/bentuk-badan.ts`, jalankan `npm run jaring` setelah mengubahnya), metrik asupan, koin, streak, quest, toko, olahraga, dan pengingat.
- Catat makan manual atau lewat foto yang dikenali AI.
- 11 mini game (`src/games/`). Tampilan bersama ada di `desain.tsx`, gambar dunia tiap game di `latar.tsx`.
- Instan (story makanan), teman, dan obrolan (`src/instan/`).

## Backend

- Lokal: XAMPP + MySQL. Impor `backend/db_sql/zimo_flutter.sql` lalu `migrasi_instan.sql`, dan salin `rahasia.contoh.php` menjadi `rahasia.php`.
- Produksi: Vercel + PostgreSQL (Neon). Untuk database baru, jalankan `backend/db_sql/postgres.sql`.
- Environment Variables di Vercel: `DATABASE_URL`, `JWT_SECRET` (teks acak panjang), dan `DEEPSEEK_API_KEY`.

Kode Flutter/Dart lama diarsipkan di `_flutter_backup/` (tidak ikut git) dan tidak dipakai lagi.
