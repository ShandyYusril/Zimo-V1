import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Svg, { Path, Rect } from 'react-native-svg';

import { useApp } from '../context';
import { t } from '../i18n';
import { makananSehat, namaMakanan } from '../services/beranda';
import { W, formatKoin, judul } from '../theme';
import type { Makanan } from '../types';
import { BouncyTap, T } from '../ui';
import { ZimoKarakter } from '../zimo';
import { Arena, FotoMakanan, HasilGame, HudGame, Pop, SampulGame, TINTA, TombolArcade } from './desain';
import { TEMA } from './latar';

const acak = (n: number) => Math.floor(Math.random() * n);
const kocok = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = acak(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// ---------- 10 ronde: tebak makanan sehat atau kurang sehat ----------
export const SehatAtauTidak = ({ daftar, onSelesai }: { daftar: Makanan[]; onSelesai: () => void }) => {
  const ronde = 10;
  const soal = useMemo(() => kocok(daftar).slice(0, ronde), [daftar]);
  const total = Math.min(ronde, soal.length);
  const [mulai, setMulai] = useState(false);
  const [riwayat, setRiwayat] = useState<boolean[]>([]);
  const [i, setI] = useState(0);
  const [skor, setSkor] = useState(0);
  const [benar, setBenar] = useState<boolean | null>(null);
  const [habis, setHabis] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const jawab = (sehat: boolean) => {
    if (benar != null || soal.length === 0) return;
    const ok = makananSehat(soal[i]) === sehat;
    setBenar(ok);
    setRiwayat((r) => [...r, ok]);
    if (ok) setSkor((s) => s + 1);
    timer.current = setTimeout(() => {
      if (i < total - 1) {
        setI((n) => n + 1);
        setBenar(null);
      } else setHabis(true);
    }, 700);
  };

  if (habis) {
    const akhir = total === ronde ? skor : Math.min(10, Math.round((skor / Math.max(1, total)) * 10));
    return <HasilGame skor={akhir} onSelesai={onSelesai} />;
  }
  if (soal.length === 0) return <View style={{ flex: 1 }} />;
  if (!mulai) {
    return <SampulGame kunci="sehat" judul={t('tanya_game')} hint={t('game_sehat_hint')} tombol={t('game_mulai_main')} onMulai={() => setMulai(true)} info={[{ ikon: 'quiz', teks: t('game_kuis_jumlah', { n: String(total) }) }]} />;
  }
  const m = soal[i];
  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <View style={{ flexDirection: 'row', marginBottom: 10 }} accessibilityLabel={`${i + 1} / ${total}`}>
        {soal.map((s, k) => (
          <View key={s.id} style={{ flex: 1, height: 14, marginHorizontal: 2, borderRadius: 7, borderWidth: 2.5, borderColor: TINTA, backgroundColor: k < riwayat.length ? (riwayat[k] ? '#8BE08A' : '#FF7B7F') : k === i ? W.kuning : TEMA.sehat.gelap }} />
        ))}
      </View>
      <Arena kunci="sehat">
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Pop kunci={i}>
            <View style={{ width: 232, paddingTop: 16, paddingBottom: 14, paddingHorizontal: 14, alignItems: 'center', borderRadius: 32, borderWidth: 4, borderColor: TINTA, backgroundColor: '#FFFFFF', transform: [{ rotate: i % 2 ? '2.5deg' : '-2.5deg' }] }}>
              <FotoMakanan makanan={m} ukuran={184} sudut={24} />
              <T style={{ ...judul(25, TINTA), textAlign: 'center', marginTop: 12 }} numberOfLines={1} adjustsFontSizeToFit>{namaMakanan(m)}</T>
              {benar != null ? (
                <View style={{ position: 'absolute', right: -22, top: -24 }}>
                  <Pop kunci={`${i}-cap`}>
                    <View style={{ width: 82, height: 82, borderRadius: 41, borderWidth: 4, borderColor: TINTA, backgroundColor: benar ? '#5FD07F' : '#F2444A', alignItems: 'center', justifyContent: 'center' }}>
                      <MaterialIcons name={benar ? 'check' : 'close'} size={58} color="#FFFFFF" />
                    </View>
                  </Pop>
                </View>
              ) : null}
            </View>
          </Pop>
        </View>
      </Arena>
      <T style={{ ...judul(18, '#FFFFFF'), textAlign: 'center', marginVertical: 10 }}>{t('tanya_game')}</T>
      <View style={{ flexDirection: 'row' }}>
        <TombolArcade onTap={() => jawab(true)} ikon="thumb-up" ukuranTeks={17} warna="#8BE08A" sisi="#3F9A4A" tinggi={60} style={{ flex: 1 }}>{t('sehat')}</TombolArcade>
        <View style={{ width: 12 }} />
        <TombolArcade onTap={() => jawab(false)} ikon="thumb-down" ukuranTeks={17} warna="#FF8B7E" sisi="#B8443B" tinggi={60} style={{ flex: 1 }}>{t('kurang_sehat')}</TombolArcade>
      </View>
    </View>
  );
};

// ---------- Tangkap makanan jatuh 30 detik ----------
type Efek = { id: number; x: number; y: number; bagus: boolean; umur: number };
type Jatuh = { id: number; makanan: Makanan; x: number; y: number; kecepatan: number };

export const GameTangkap = ({ daftar, onSelesai }: { daftar: Makanan[]; onSelesai: () => void }) => {
  const [, setTick] = useState(0);
  const [mulai, setMulai] = useState(false);
  const items = useRef<Jatuh[]>([]);
  const efek = useRef<Efek[]>([]);
  const tick = useRef(0);
  const poin = useRef(0);
  const seq = useRef(0);
  const [habis, setHabis] = useState(false);
  const [skorAkhir, setSkorAkhir] = useState(0);
  const ukuran = useRef({ w: 300, h: 400 });
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const daftarRef = useRef(daftar);
  daftarRef.current = daftar;

  useEffect(() => {
    if (!mulai) return;
    timer.current = setInterval(() => {
      tick.current++;
      for (const e of efek.current) e.umur++;
      efek.current = efek.current.filter((e) => e.umur < 18);
      const { w, h } = ukuran.current;
      if (tick.current % 18 === 0) {
        const sehat = Math.random() < 0.5;
        let cocok = daftarRef.current.filter((m) => makananSehat(m) === sehat);
        if (cocok.length === 0) cocok = daftarRef.current;
        if (cocok.length > 0) {
          items.current.push({
            id: ++seq.current,
            makanan: cocok[acak(cocok.length)],
            x: Math.random() * Math.max(0, w - 64),
            y: -50,
            kecepatan: 150 + Math.random() * 120,
          });
        }
      }
      for (const it of items.current) it.y += it.kecepatan * 0.04;
      items.current = items.current.filter((it) => it.y <= h);
      const sisa = Math.max(0, 30 - Math.floor((tick.current * 40) / 1000));
      if (sisa === 0) {
        if (timer.current) clearInterval(timer.current);
        setSkorAkhir(clamp(Math.round(poin.current / 2), 0, 10));
        setHabis(true);
        return;
      }
      setTick((x) => x + 1);
    }, 40);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [mulai]);

  const sisa = Math.max(0, 30 - Math.floor((tick.current * 40) / 1000));
  if (habis) return <HasilGame skor={skorAkhir} onSelesai={onSelesai} />;
  if (!mulai) {
    return <SampulGame kunci="tangkap" judul={t('game_tangkap_desc')} hint={t('tanya_tangkap')} tombol={t('game_mulai_main')} onMulai={() => setMulai(true)} info={[{ ikon: 'timer', teks: t('game_kuis_detik', { n: '30' }) }]} />;
  }
  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <HudGame sisa={sisa} total={30} poin={poin.current} />
      <T style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '600', textAlign: 'center', marginBottom: 8 }}>{t('tanya_tangkap')}</T>
      <Arena
        kunci="tangkap"
        onLayout={(e) => {
          ukuran.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height };
        }}
      >
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 8, alignItems: 'center' }}>
          <ZimoKarakter tinggi={116} gambar="zimo_semangat" />
        </View>
        {items.current.map((it) => (
          <Pressable
            key={it.id}
            onPressIn={() => {
              const bagus = makananSehat(it.makanan);
              items.current = items.current.filter((x) => x.id !== it.id);
              poin.current += bagus ? 1 : -1;
              efek.current.push({ id: it.id, x: it.x, y: it.y, bagus, umur: 0 });
              setTick((x) => x + 1);
            }}
            hitSlop={6}
            style={{ position: 'absolute', left: it.x, top: it.y, transform: [{ rotate: `${Math.sin(it.y * 0.02 + it.id) * 14}deg` }] }}
          >
            <FotoMakanan makanan={it.makanan} ukuran={66} />
          </Pressable>
        ))}
        {efek.current.map((e) => (
          <View key={e.id} pointerEvents="none" style={{ position: 'absolute', left: e.x + 8, top: e.y - e.umur * 2, opacity: 1 - e.umur / 18 }}>
            <View style={{ minWidth: 48, height: 40, paddingHorizontal: 9, borderRadius: 20, borderWidth: 3, borderColor: TINTA, backgroundColor: e.bagus ? W.kuning : '#FF7B7F', alignItems: 'center', justifyContent: 'center' }}>
              <T style={judul(21, TINTA)}>{e.bagus ? '+1' : '-1'}</T>
            </View>
          </View>
        ))}
      </Arena>
    </View>
  );
};

// Punggung kartu: pola wajik dengan bintang
const PunggungKartu = React.memo(() => (
  <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
    <Rect width={100} height={100} fill="#F2444A" />
    {[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => <Path key={`${r}${c}`} d={`M${c * 25} ${r * 25 - 9} l9 9 l-9 9 l-9 -9 Z`} fill="#D9303A" />))}
    <Rect x={9} y={9} width={82} height={82} rx={12} fill="none" stroke="#FFFFFF" strokeWidth={3} />
    <Path d="M50 24 L57.4 41 L76 42.8 L62 55 L66.2 73 L50 63.4 L33.8 73 L38 55 L24 42.8 L42.6 41 Z" fill="#FFE600" stroke={TINTA} strokeWidth={3.5} strokeLinejoin="round" />
  </Svg>
));
PunggungKartu.displayName = 'PunggungKartu';

// ---------- Kartu ingatan: 6 pasang ----------
export const GameKartu = ({ daftar, onSelesai }: { daftar: Makanan[]; onSelesai: () => void }) => {
  const kartu = useMemo(() => {
    const pilih = kocok(daftar).slice(0, 6);
    return kocok([...pilih, ...pilih]);
  }, [daftar]);
  const [mulai, setMulai] = useState(false);
  const [terbuka, setTerbuka] = useState<number[]>([]);
  const [cocok, setCocok] = useState<number[]>([]);
  const [langkah, setLangkah] = useState(0);
  const kunci = useRef(false);
  const [habis, setHabis] = useState(false);
  const { width } = useWindowDimensions();
  const kartuW = (width - 36 - 20) / 3;

  useEffect(() => {
    if (terbuka.length < 2) return;
    const [a, b] = terbuka;
    kunci.current = true;
    setLangkah((l) => l + 1);
    const tm = setTimeout(() => {
      setCocok((c) => (kartu[a]?.id === kartu[b]?.id ? [...c, a, b] : c));
      setTerbuka([]);
      kunci.current = false;
    }, 700);
    return () => clearTimeout(tm);
  }, [terbuka]);

  useEffect(() => {
    if (kartu.length > 0 && cocok.length === kartu.length) setHabis(true);
  }, [cocok, kartu]);

  if (habis) return <HasilGame skor={clamp(16 - langkah, 1, 10)} onSelesai={onSelesai} />;
  if (kartu.length === 0) return <View style={{ flex: 1 }} />;

  if (!mulai) {
    return <SampulGame kunci="kartu" judul={t('game_kartu_desc')} hint={t('game_kartu_hint')} tombol={t('game_mulai_main')} onMulai={() => setMulai(true)} />;
  }

  const buka = (i: number) => {
    if (kunci.current || terbuka.includes(i) || cocok.includes(i)) return;
    setTerbuka((tb) => (tb.length < 2 ? [...tb, i] : tb));
  };

  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 3, borderColor: TINTA, backgroundColor: '#FFFBEF' }}>
          <MaterialIcons name="touch-app" size={19} color={TINTA} />
          <T style={{ ...judul(17, TINTA), marginLeft: 5 }}>{`${t('langkah')}: ${langkah}`}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 36, paddingHorizontal: 14, marginLeft: 8, borderRadius: 18, borderWidth: 3, borderColor: TINTA, backgroundColor: W.kuning }}>
          <MaterialIcons name="style" size={19} color={TINTA} />
          <T style={{ ...judul(17, TINTA), marginLeft: 5 }}>{`${cocok.length / 2} / ${kartu.length / 2}`}</T>
        </View>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignContent: 'center' }}>
        {kartu.map((m, i) => {
          const pas = cocok.includes(i);
          const tampil = pas || terbuka.includes(i);
          return (
            <BouncyTap key={i} onTap={() => buka(i)} style={{ width: kartuW, height: kartuW * 1.16, marginBottom: 10 }}>
              <Pop kunci={tampil ? 1 : 0}>
                <View style={{ height: kartuW * 1.16, borderRadius: 20, borderWidth: 3, borderColor: TINTA, overflow: 'hidden', backgroundColor: pas ? '#B9F08A' : '#FFFBEF', alignItems: 'center', justifyContent: 'center' }}>
                  {tampil ? (
                    <>
                      <FotoMakanan makanan={m} ukuran={kartuW * 0.72} tepi={2.5} />
                      <T style={{ color: TINTA, fontSize: 11.5, fontWeight: '700', marginTop: 5, marginHorizontal: 5 }} numberOfLines={1}>{namaMakanan(m)}</T>
                    </>
                  ) : (
                    <PunggungKartu />
                  )}
                </View>
              </Pop>
            </BouncyTap>
          );
        })}
      </ScrollView>
    </View>
  );
};

// ---------- Game budget: pilih 3 makanan dalam anggaran ----------
export const GameBudget = ({ daftar, onSelesai }: { daftar: Makanan[]; onSelesai: () => void }) => {
  const { showSnack } = useApp();
  const ronde = 5;
  const [mulai, setMulai] = useState(false);
  const [pilihan, setPilihan] = useState<Makanan[]>([]);
  const [dipilih, setDipilih] = useState<Makanan[]>([]);
  const [rondeSekarang, setRondeSekarang] = useState(0);
  const [budget, setBudget] = useState(30000);
  const [terpakai, setTerpakai] = useState(0);
  const [poin, setPoin] = useState(0);
  const [habis, setHabis] = useState(false);
  const { width } = useWindowDimensions();
  const kartuW = (width - 36 - 20) / 3;

  const harga = (m: Makanan) => 4000 + ((m.id * 1700) % 8500) + (m.kategori === 'protein' ? 3500 : 0);

  const soalBaru = () => {
    setDipilih([]);
    setTerpakai(0);
    setBudget(24000 + acak(4) * 2000);
    setPilihan(kocok(daftar).slice(0, 6));
  };

  const mulaiGame = () => {
    setMulai(true);
    soalBaru();
  };

  const pilih = (m: Makanan) => {
    if (dipilih.length >= 3 || dipilih.some((d) => d.id === m.id)) return;
    const h = harga(m);
    if (terpakai + h > budget) {
      showSnack(t('game_budget_lebih'));
      return;
    }
    setDipilih((d) => [...d, m]);
    setTerpakai((v) => v + h);
  };

  const hapus = (m: Makanan) => {
    if (!dipilih.some((d) => d.id === m.id)) return;
    setDipilih((d) => d.filter((x) => x.id !== m.id));
    setTerpakai((v) => v - harga(m));
  };

  const selesaiRonde = () => {
    if (dipilih.length < 3) return;
    const sehat = dipilih.filter((m) => makananSehat(m)).length;
    const tambah = sehat * 2 + (terpakai <= budget ? 2 : 0);
    const totalPoin = poin + tambah;
    setPoin(totalPoin);
    if (rondeSekarang === ronde - 1) setHabis(true);
    else {
      setRondeSekarang((r) => r + 1);
      soalBaru();
    }
  };

  if (habis) return <HasilGame skor={clamp(Math.round(poin / 2), 0, 10)} onSelesai={onSelesai} />;

  if (!mulai) {
    return <SampulGame kunci="budget" judul={t('game_budget_intro')} hint={t('game_budget_hint')} tombol={t('game_budget_mulai')} ikon="shopping-basket" onMulai={mulaiGame} />;
  }

  const sisaUang = Math.max(0, budget - terpakai);
  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <HudGame poin={poin}>
        <View style={{ flex: 1, height: 34, marginLeft: 8, borderRadius: 17, borderWidth: 3, borderColor: TINTA, backgroundColor: '#FFFBEF', overflow: 'hidden', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(sisaUang / budget) * 100}%`, backgroundColor: '#8BE08A' }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name="account-balance-wallet" size={18} color={TINTA} />
            <T style={{ ...judul(16, TINTA), marginLeft: 5 }}>{`Rp ${formatKoin(sisaUang)}`}</T>
          </View>
        </View>
        <T style={{ ...judul(17, '#FFFFFF'), marginLeft: 10 }}>{`${rondeSekarang + 1}/${ronde}`}</T>
      </HudGame>
      <Arena kunci="budget" tinggi={168}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 8, bottom: 6 }}>
          <ZimoKarakter tinggi={122} gambar={dipilih.length === 3 ? 'zimo_semangat' : 'zimo_normal'} />
        </View>
        <View style={{ position: 'absolute', left: 92, right: 10, bottom: 14, height: 92, borderRadius: 22, borderWidth: 3, borderColor: TINTA, backgroundColor: '#E3A862', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' }}>
          {[0, 1, 2].map((k) =>
            dipilih[k] ? (
              <Pop key={k} kunci={dipilih[k].id}>
                <FotoMakanan makanan={dipilih[k]} ukuran={64} />
              </Pop>
            ) : (
              <View key={k} style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 2.5, borderStyle: 'dashed', borderColor: '#7E4A26', backgroundColor: 'rgba(126,74,38,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                <T style={judul(24, '#7E4A26')}>+</T>
              </View>
            ),
          )}
        </View>
      </Arena>
      <T style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'center', marginVertical: 9 }}>{t('game_budget_pilih')}</T>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignContent: 'flex-start' }}>
        {pilihan.map((m) => {
          const dip = dipilih.some((d) => d.id === m.id);
          const mahal = !dip && harga(m) > sisaUang;
          return (
            <BouncyTap key={m.id} onTap={() => (dip ? hapus(m) : pilih(m))} style={{ width: kartuW, marginBottom: 10 }}>
              <View style={{ paddingTop: 9, borderRadius: 20, borderWidth: 3, borderColor: TINTA, backgroundColor: dip ? W.kuning : '#FFFBEF', alignItems: 'center', overflow: 'hidden' }}>
                <FotoMakanan makanan={m} ukuran={kartuW * 0.66} sudut={16} tepi={2.5} />
                <T style={{ color: TINTA, fontWeight: '700', fontSize: 12, marginVertical: 5, marginHorizontal: 4 }} numberOfLines={1}>
                  {namaMakanan(m)}
                </T>
                <View style={{ alignSelf: 'stretch', height: 28, borderTopWidth: 3, borderColor: TINTA, backgroundColor: mahal ? '#FF8B7E' : '#8BE08A', alignItems: 'center', justifyContent: 'center' }}>
                  <T style={judul(15, TINTA)}>{`Rp ${formatKoin(harga(m))}`}</T>
                </View>
              </View>
            </BouncyTap>
          );
        })}
      </ScrollView>
      <View style={{ height: 8 }} />
      <TombolArcade onTap={selesaiRonde} disabled={dipilih.length !== 3} ikon="shopping-basket">
        {`${t('selesai')} (${dipilih.length}/3)`}
      </TombolArcade>
    </View>
  );
};
