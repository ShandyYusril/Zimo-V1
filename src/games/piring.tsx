import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { pilihTeks, t } from '../i18n';
import { bunyiKlik } from '../services/suara';
import { FONT, W, judul } from '../theme';
import type { Makanan } from '../types';
import { BouncyTap, T, Tombol } from '../ui';
import { HasilGame } from '../widgets';
import { ZimoInteraktif } from '../zimo';

type Misi = { judulId: string; judulEn: string; petunjukId: string; petunjukEn: string; ikon: string; kategori: string[] };
const MISI: Misi[] = [
  { judulId: 'Bekal Ceria', judulEn: 'Cheerful Lunchbox', petunjukId: 'Bikin bekal yang bikin Zimo kuat belajar', petunjukEn: 'Build a lunchbox that keeps Zimo strong for school', ikon: '🍱', kategori: ['karbo', 'protein', 'sayur'] },
  { judulId: 'Sarapan Super', judulEn: 'Super Breakfast', petunjukId: 'Isi energi sebelum mulai beraktivitas', petunjukEn: 'Fill up before starting the day', ikon: '🌞', kategori: ['karbo', 'buah', 'protein'] },
  { judulId: 'Hidrasi Segar', judulEn: 'Fresh Hydration', petunjukId: 'Pilih kombinasi segar untuk tubuhmu', petunjukEn: 'Pick a fresh combination for your body', ikon: '💧', kategori: ['minuman', 'buah', 'sayur'] },
  { judulId: 'Piring Pelangi', judulEn: 'Rainbow Plate', petunjukId: 'Buat piring penuh warna dan gizi', petunjukEn: 'Make a plate full of colour and nutrients', ikon: '🌈', kategori: ['sayur', 'buah', 'protein'] },
  { judulId: 'Recharge!', judulEn: 'Recharge!', petunjukId: 'Pulihkan tenaga setelah bermain', petunjukEn: 'Recover your energy after playing', ikon: '⚡', kategori: ['karbo', 'protein', 'minuman'] },
];

const kocok = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const DURASI = 15;

export const PiringPelangi = ({ daftar, onSelesai }: { daftar: Makanan[]; onSelesai: () => void }) => {
  const { width } = useWindowDimensions();
  const [, setR] = useState(0);
  const paksa = () => setR((x) => x + 1);
  const [mulai, setMulai] = useState(false);
  const [habis, setHabis] = useState(false);
  const st = useRef({
    ronde: 0,
    poin: 0,
    combo: 0,
    sisa: DURASI,
    terpilih: new Set<number>(),
    tangan: [] as Makanan[],
    memproses: false,
    feedback: null as string | null,
    bagus: false,
  }).current;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const hidup = useRef(true);
  const daftarRef = useRef(daftar);
  daftarRef.current = daftar;

  useEffect(() => {
    hidup.current = true;
    return () => {
      hidup.current = false;
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  const buatTangan = (ronde: number): Makanan[] => {
    const hasil: Makanan[] = [];
    for (const kategori of MISI[ronde].kategori) {
      const kandidat = kocok(daftarRef.current.filter((m) => m.kategori === kategori && !hasil.some((h) => h.id === m.id)));
      if (kandidat.length > 0) hasil.push(kandidat[0]);
    }
    for (const m of kocok(daftarRef.current.filter((x) => !hasil.some((h) => h.id === x.id)))) {
      if (hasil.length >= 6) break;
      hasil.push(m);
    }
    for (const m of daftarRef.current) {
      if (hasil.length >= 6) break;
      hasil.push(m);
    }
    return kocok(hasil);
  };

  const sajikan = async () => {
    if (st.memproses) return;
    st.memproses = true;
    const misi = MISI[st.ronde];
    const target = new Set(misi.kategori);
    const kategoriTerpilih = new Set([...st.terpilih].map((i) => st.tangan[i]?.kategori));
    let cocok = 0;
    for (const k of kategoriTerpilih) if (target.has(k)) cocok++;
    const waktuHabis = st.sisa === 0;
    const sempurna = !waktuHabis && st.terpilih.size === 3 && cocok === target.size;
    const comboBerikut = sempurna ? st.combo + 1 : 0;
    const hadiah = cocok * 2 + (sempurna ? 2 : 0) + (sempurna && st.sisa >= 10 ? 1 : 0) + (comboBerikut >= 2 ? 1 : 0);
    st.feedback = waktuHabis
      ? t('game_piring_timeout')
      : comboBerikut >= 2
        ? t('game_piring_combo', { n: String(comboBerikut), p: String(hadiah) })
        : sempurna
          ? t('game_piring_perfect', { n: String(hadiah) })
          : t('game_piring_benar', { n: String(cocok) });
    st.poin += hadiah;
    st.combo = comboBerikut;
    st.bagus = sempurna;
    paksa();
    await new Promise((r) => setTimeout(r, 850));
    if (!hidup.current) return;
    if (st.ronde === MISI.length - 1) {
      if (timer.current) clearInterval(timer.current);
      setHabis(true);
      return;
    }
    st.ronde++;
    st.sisa = DURASI;
    st.terpilih.clear();
    st.feedback = null;
    st.memproses = false;
    st.tangan = buatTangan(st.ronde);
    paksa();
  };

  useEffect(() => {
    if (!mulai) return;
    timer.current = setInterval(() => {
      if (st.memproses) return;
      if (st.sisa <= 1) {
        st.sisa = 0;
        sajikan();
        return;
      }
      st.sisa--;
      paksa();
    }, 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [mulai]);

  const mulaiGame = () => {
    if (mulai || daftar.length === 0) return;
    st.tangan = buatTangan(0);
    setMulai(true);
  };

  if (habis) return <HasilGame skor={Math.min(10, Math.max(0, Math.round((st.poin / (MISI.length * 9)) * 10)))} onSelesai={onSelesai} />;

  if (!mulai) {
    const badge = (ikon: string, teks: string) => (
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.16)' }}>
        <T style={{ fontSize: 14 }}>{ikon}</T>
        <View style={{ width: 3 }} />
        <T style={{ color: '#FFFFFF', fontSize: 9.5, fontWeight: '700' }}>{teks}</T>
      </View>
    );
    return (
      <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
        <ScrollView>
          <View style={{ alignItems: 'center' }}>
            <View style={{ height: 168, alignSelf: 'stretch', borderRadius: 30, backgroundColor: '#FFD27A', alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ position: 'absolute', left: 22, top: 22, fontSize: 32 }}>🥕</T>
              <T style={{ position: 'absolute', right: 26, top: 34, fontSize: 34 }}>🍎</T>
              <T style={{ position: 'absolute', left: 45, bottom: 26, fontSize: 30 }}>🥦</T>
              <T style={{ position: 'absolute', right: 44, bottom: 23, fontSize: 30 }}>💧</T>
              <ZimoInteraktif tinggi={132} />
            </View>
            <View style={{ height: 8 }} />
            <T style={judul(26, W.kuning)}>{t('game_piring_intro')}</T>
            <View style={{ height: 7 }} />
            <T style={{ color: '#FFFFFF', fontSize: 12.5, lineHeight: 18.1, fontWeight: '600', textAlign: 'center' }}>{t('game_piring_hint')}</T>
            <View style={{ height: 12 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
              {badge('⏱️', t('game_piring_detik'))}
              <View style={{ width: 8 }} />
              {badge('🔥', t('game_piring_ronde'))}
              <View style={{ width: 8 }} />
              {badge('⭐', t('game_piring_combo_label'))}
            </View>
          </View>
        </ScrollView>
        <Tombol onTap={mulaiGame} warna={W.kuning} warnaTeks={W.hijauTua} ikon="restaurant" style={{ alignSelf: 'stretch' }}>
          {t('game_piring_mulai')}
        </Tombol>
      </View>
    );
  }

  const misi = MISI[st.ronde];
  const terpilihMakanan = [...st.terpilih].map((i) => st.tangan[i]).filter(Boolean);
  const kartuW = (width - 36 - 14) / 3;
  const kartuH = kartuW / 0.9;
  const status = (teks: string, warna: string, emoji: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.16)' }}>
      <T style={{ fontSize: 15, color: warna }}>{emoji}</T>
      <View style={{ width: 4 }} />
      <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{teks}</T>
    </View>
  );

  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.16)' }}>
          <T style={{ fontSize: 14 }}>🚩</T>
          <T style={{ color: W.kuning, fontWeight: '900', fontSize: 12, marginLeft: 4 }}>{`${st.ronde + 1}/${MISI.length}`}</T>
        </View>
        <View style={{ width: 7 }} />
        {status(String(st.poin), W.limau, '⭐')}
        {st.combo > 0 ? (
          <>
            <View style={{ width: 7 }} />
            {status(`x${st.combo}`, W.oranye, '🔥')}
          </>
        ) : null}
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.16)' }}>
          <T style={{ fontSize: 14 }}>⏱️</T>
          <T style={{ color: st.sisa <= 5 ? W.merah : W.kuning, fontWeight: '900', fontSize: 12, marginLeft: 4 }}>{String(st.sisa)}</T>
        </View>
      </View>
      <View style={{ height: 7 }} />
      <View style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.16)', flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: W.kuning, alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontSize: 24 }}>{misi.ikon}</T>
        </View>
        <View style={{ width: 9 }} />
        <View style={{ flex: 1 }}>
          <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>{pilihTeks(misi.judulId, misi.judulEn)}</T>
          <T style={{ color: 'rgba(255,255,255,0.7)', fontSize: 10.5, fontWeight: '600' }} numberOfLines={1}>{pilihTeks(misi.petunjukId, misi.petunjukEn)}</T>
        </View>
        <View style={{ width: 6 }} />
        <T style={{ color: W.kuning, fontWeight: '800', fontSize: 10 }}>{`${misi.kategori.length} ${t('game_piring_warna')}`}</T>
      </View>
      <View style={{ height: 7 }} />
      <View style={{ height: 108, borderRadius: 24, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#E0EBC9', alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ color: W.hijauTua, fontWeight: '800', fontSize: 10 }}>{t('game_piring_piring')}</T>
        <View style={{ height: 4 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
          {[0, 1, 2].map((index) => (
            <View
              key={index}
              style={{
                marginHorizontal: 5,
                width: 55,
                height: 55,
                borderRadius: 28,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: index < terpilihMakanan.length ? '#FFFFFF' : 'rgba(255,255,255,0.45)',
                borderWidth: 2,
                borderColor: index < terpilihMakanan.length ? W.hijau : '#FFFFFF',
              }}
            >
              {index < terpilihMakanan.length ? (
                <T style={{ fontSize: 28 }}>{terpilihMakanan[index].ikon}</T>
              ) : (
                <T style={{ color: W.hijau, fontSize: 24, fontWeight: '900' }}>+</T>
              )}
            </View>
          ))}
        </View>
      </View>
      {st.feedback != null ? (
        <>
          <View style={{ height: 4 }} />
          <T style={{ color: st.bagus ? W.kuning : '#FFFFFF', fontWeight: '800', fontSize: 13, textAlign: 'center' }}>{st.feedback}</T>
        </>
      ) : null}
      <View style={{ height: 4 }} />
      <T style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' }}>{t('game_piring_pilih')}</T>
      <View style={{ height: 4 }} />
      <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {st.tangan.map((m, index) => {
          const dip = st.terpilih.has(index);
          return (
            <BouncyTap
              key={m.id}
              onTap={() => {
                if (!mulai || st.memproses) return;
                bunyiKlik();
                if (st.terpilih.has(index)) st.terpilih.delete(index);
                else if (st.terpilih.size < 3) st.terpilih.add(index);
                paksa();
              }}
              style={{ width: kartuW, height: kartuH, marginBottom: 7 }}
            >
              <View
                style={{
                  flex: 1,
                  paddingHorizontal: 4,
                  paddingTop: 6,
                  paddingBottom: 4,
                  borderRadius: 16,
                  borderWidth: 2,
                  borderColor: dip ? '#FFFFFF' : 'transparent',
                  backgroundColor: dip ? W.kuning : '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <T style={{ fontSize: 29 }}>{m.ikon}</T>
                <View style={{ height: 2 }} />
                <T style={{ color: W.teks, fontSize: 9.5, fontWeight: '800', textAlign: 'center' }} numberOfLines={1}>{m.namaId}</T>
                {dip ? <T style={{ color: W.hijauTua, fontSize: 12, fontWeight: '900' }}>✔</T> : null}
              </View>
            </BouncyTap>
          );
        })}
      </ScrollView>
      <View style={{ height: 7 }} />
      <Tombol
        onTap={st.terpilih.size === 0 || st.memproses ? undefined : sajikan}
        disabled={st.terpilih.size === 0 || st.memproses}
        warna={W.limau}
        warnaTeks={W.hijauTua}
        ikon="check-circle"
        style={{ alignSelf: 'stretch' }}
      >
        {t('game_piring_sajikan')}
      </Tombol>
    </View>
  );
};
