import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';

import { pilihTeks, t } from '../i18n';
import { bunyiKlik } from '../services/suara';
import { namaMakanan } from '../services/beranda';
import { W, judul } from '../theme';
import type { Makanan } from '../types';
import { BouncyTap, T } from '../ui';
import { Arena, FotoMakanan, HasilGame, HudGame, PapanMisi, Pop, SampulGame, TINTA, TombolArcade } from './desain';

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
    return (
      <SampulGame
        kunci="piring"
        judul={t('game_piring_intro')}
        hint={t('game_piring_hint')}
        tombol={t('game_piring_mulai')}
        ikon="restaurant"
        onMulai={mulaiGame}
        info={[
          { ikon: 'timer', teks: t('game_piring_detik') },
          { ikon: 'flag', teks: t('game_piring_ronde') },
          { ikon: 'local-fire-department', teks: t('game_piring_combo_label') },
        ]}
      />
    );
  }

  const misi = MISI[st.ronde];
  const terpilihMakanan = [...st.terpilih].map((i) => st.tangan[i]).filter(Boolean);
  const kartuW = (width - 36 - 14) / 3;
  const kartuH = kartuW / 0.9;
  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <HudGame sisa={st.sisa} total={DURASI} poin={st.poin} combo={st.combo} />
      <Pop kunci={st.ronde}>
        <PapanMisi
          kunci="piring"
          emoji={misi.ikon}
          judul={pilihTeks(misi.judulId, misi.judulEn)}
          isi={pilihTeks(misi.petunjukId, misi.petunjukEn)}
          kanan={<T style={{ ...judul(17, W.kuning), marginHorizontal: 6 }}>{`${st.ronde + 1}/${MISI.length}`}</T>}
        />
      </Pop>
      <Arena kunci="piring" tinggi={148}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 268, height: 116, borderRadius: 58, borderWidth: 3, borderColor: TINTA, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ position: 'absolute', left: 9, right: 9, top: 9, bottom: 9, borderRadius: 48, backgroundColor: '#E9F2F5' }} />
            <View style={{ flexDirection: 'row' }}>
              {[0, 1, 2].map((index) =>
                index < terpilihMakanan.length ? (
                  <Pop key={index} kunci={terpilihMakanan[index].id} style={{ marginHorizontal: 5 }}>
                    <FotoMakanan makanan={terpilihMakanan[index]} ukuran={66} />
                  </Pop>
                ) : (
                  <View key={index} style={{ marginHorizontal: 5, width: 66, height: 66, borderRadius: 33, borderWidth: 2.5, borderStyle: 'dashed', borderColor: '#8FA6AF', alignItems: 'center', justifyContent: 'center' }}>
                    <T style={judul(26, '#8FA6AF')}>+</T>
                  </View>
                ),
              )}
            </View>
          </View>
        </View>
        {st.feedback != null ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 10, right: 10, top: 8, alignItems: 'center' }}>
            <Pop kunci={st.feedback}>
              <View style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, borderWidth: 3, borderColor: TINTA, backgroundColor: st.bagus ? W.kuning : '#FFFFFF' }}>
                <T style={{ ...judul(16, TINTA), textAlign: 'center' }}>{st.feedback}</T>
              </View>
            </Pop>
          </View>
        ) : null}
      </Arena>
      <T style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'center', marginVertical: 8 }}>{t('game_piring_pilih')}</T>
      <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignContent: 'flex-start' }}>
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
                  height: kartuH,
                  paddingHorizontal: 5,
                  borderRadius: 18,
                  borderWidth: 3,
                  borderColor: TINTA,
                  backgroundColor: dip ? W.kuning : '#FFFBEF',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FotoMakanan makanan={m} ukuran={kartuW * 0.62} tepi={2.5} />
                <T style={{ color: TINTA, fontSize: 11.5, fontWeight: '700', textAlign: 'center', marginTop: 5 }} numberOfLines={1}>{namaMakanan(m)}</T>
              </View>
            </BouncyTap>
          );
        })}
      </ScrollView>
      <View style={{ height: 7 }} />
      <TombolArcade
        onTap={st.terpilih.size === 0 || st.memproses ? undefined : sajikan}
        disabled={st.terpilih.size === 0 || st.memproses}
        ikon="check-circle"
      >
        {t('game_piring_sajikan')}
      </TombolArcade>
    </View>
  );
};
