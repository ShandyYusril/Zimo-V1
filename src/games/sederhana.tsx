import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';

import { useApp } from '../context';
import { t } from '../i18n';
import { makananSehat } from '../services/beranda';
import { FONT, W, formatKoin, judul } from '../theme';
import type { Makanan } from '../types';
import { BouncyTap, T, Tombol } from '../ui';
import { HasilGame } from '../widgets';
import { ZimoInteraktif } from '../zimo';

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
  const m = soal[i];
  const tombol = (teks: string, warna: string, onTap: () => void) => (
    <BouncyTap onTap={onTap} style={{ flex: 1 }}>
      <View style={{ height: 54, borderRadius: 27, backgroundColor: warna, alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>{teks}</T>
      </View>
    </BouncyTap>
  );
  return (
    <View style={{ flex: 1, paddingHorizontal: 28, paddingBottom: 28 }}>
      <T style={{ color: '#FFFFFF', fontWeight: '700', textAlign: 'center' }}>{`${i + 1} / ${total}`}</T>
      <View style={{ height: 6 }} />
      <T style={{ color: '#FFFFFF', fontWeight: '600', textAlign: 'center' }}>{t('tanya_game')}</T>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View
          style={{
            width: 190,
            padding: 20,
            alignItems: 'center',
            borderRadius: 34,
            backgroundColor: benar == null ? '#FFFFFF' : benar ? W.limau : '#FFB3B3',
          }}
        >
          <T style={{ fontSize: 76 }}>{m.ikon}</T>
          <T style={{ fontWeight: '800', fontSize: 17, textAlign: 'center' }}>{m.namaId}</T>
        </View>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {tombol(t('sehat'), W.hijau, () => jawab(true))}
        <View style={{ width: 14 }} />
        {tombol(t('kurang_sehat'), '#FF6B6B', () => jawab(false))}
      </View>
    </View>
  );
};

// ---------- Tangkap makanan jatuh 30 detik ----------
type Jatuh = { id: number; makanan: Makanan; x: number; y: number; kecepatan: number };

export const GameTangkap = ({ daftar, onSelesai }: { daftar: Makanan[]; onSelesai: () => void }) => {
  const [, setTick] = useState(0);
  const items = useRef<Jatuh[]>([]);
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
    timer.current = setInterval(() => {
      tick.current++;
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
  }, []);

  const sisa = Math.max(0, 30 - Math.floor((tick.current * 40) / 1000));
  if (habis) return <HasilGame skor={skorAkhir} onSelesai={onSelesai} />;
  return (
    <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: 20 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T style={{ color: '#FFFFFF', fontWeight: '800' }}>{`${t('waktu')}: ${sisa}`}</T>
        <T style={{ color: '#FFFFFF', fontWeight: '800' }}>{`${t('poin')}: ${poin.current}`}</T>
      </View>
      <View style={{ height: 4 }} />
      <T style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600', textAlign: 'center' }}>{t('tanya_tangkap')}</T>
      <View style={{ height: 8 }} />
      <View
        style={{ flex: 1, borderRadius: 24, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.25)' }}
        onLayout={(e) => {
          ukuran.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height };
        }}
      >
        {items.current.map((it) => (
          <Pressable
            key={it.id}
            onPressIn={() => {
              items.current = items.current.filter((x) => x.id !== it.id);
              poin.current += makananSehat(it.makanan) ? 1 : -1;
              setTick((x) => x + 1);
            }}
            style={{ position: 'absolute', left: it.x, top: it.y, width: 64, height: 64, borderRadius: 32, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}
          >
            <T style={{ ...judul(36, W.teks), lineHeight: 42 }}>{it.makanan.ikon}</T>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

// ---------- Kartu ingatan: 6 pasang ----------
export const GameKartu = ({ daftar, onSelesai }: { daftar: Makanan[]; onSelesai: () => void }) => {
  const kartu = useMemo(() => {
    const pilih = kocok(daftar).slice(0, 6);
    return kocok([...pilih, ...pilih]);
  }, [daftar]);
  const [terbuka, setTerbuka] = useState<number[]>([]);
  const [cocok, setCocok] = useState<number[]>([]);
  const [langkah, setLangkah] = useState(0);
  const kunci = useRef(false);
  const [habis, setHabis] = useState(false);
  const { width } = useWindowDimensions();
  const kartuW = (width - 48 - 24) / 3;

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

  const buka = (i: number) => {
    if (kunci.current || terbuka.includes(i) || cocok.includes(i)) return;
    setTerbuka((tb) => (tb.length < 2 ? [...tb, i] : tb));
  };

  return (
    <View style={{ flex: 1, paddingHorizontal: 24, paddingBottom: 24 }}>
      <T style={{ color: '#FFFFFF', fontWeight: '800', textAlign: 'center' }}>{`${t('langkah')}: ${langkah}`}</T>
      <View style={{ height: 12 }} />
      <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {kartu.map((m, i) => {
          const tampil = terbuka.includes(i) || cocok.includes(i);
          return (
            <BouncyTap key={i} onTap={() => buka(i)} style={{ width: kartuW, height: kartuW, marginBottom: 12 }}>
              <View
                style={{
                  flex: 1,
                  borderRadius: 20,
                  borderWidth: 3,
                  borderColor: '#FFFFFF',
                  backgroundColor: cocok.includes(i) ? W.limau : tampil ? '#FFFFFF' : W.hijau,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {tampil ? (
                  <T style={{ fontSize: 40 }}>{m.ikon}</T>
                ) : (
                  <T style={judul(40, '#FFFFFF')}>?</T>
                )}
              </View>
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
  const kartuW = (width - 36 - 10) / 2;
  const kartuH = kartuW / 1.08;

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
    return (
      <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
        <ScrollView>
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 170, height: 170, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ ...StyleSheet.absoluteFillObject, borderRadius: 85, backgroundColor: '#173963' }} />
              <View style={{ position: 'absolute', top: 24, right: 15, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 2, borderColor: W.teks, backgroundColor: W.kuning }}>
                <T style={{ fontWeight: '900', fontSize: 10 }}>Rp 12k</T>
              </View>
              <View style={{ position: 'absolute', bottom: 24, left: 12, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 2, borderColor: W.teks, backgroundColor: W.kuning }}>
                <T style={{ fontWeight: '900', fontSize: 10 }}>Rp 8k</T>
              </View>
              <ZimoInteraktif tinggi={138} />
            </View>
            <View style={{ height: 4 }} />
            <T style={judul(25, W.kuning)}>{t('game_budget_intro')}</T>
            <View style={{ height: 8 }} />
            <T style={{ color: '#FFFFFF', fontSize: 12.5, lineHeight: 18.1, fontWeight: '600', textAlign: 'center' }}>{t('game_budget_hint')}</T>
          </View>
        </ScrollView>
        <Tombol onTap={mulaiGame} warna={W.kuning} warnaTeks={W.hijauTua} ikon="shopping-basket" style={{ alignSelf: 'stretch' }}>
          {t('game_budget_mulai')}
        </Tombol>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 76, height: 76 }}>
          <ZimoInteraktif tinggi={65} />
        </View>
        <View style={{ width: 8 }} />
        <View style={{ flex: 1 }}>
          <T style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>{`${t('game_budget')} ${rondeSekarang + 1}/${ronde}`}</T>
          <View style={{ height: 4 }} />
          <View style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, backgroundColor: W.kuning }}>
            <T style={{ color: W.hijauTua, fontWeight: '900', fontSize: 12 }}>{`${t('game_budget_sisa')}: Rp ${formatKoin(Math.max(0, budget - terpakai))}`}</T>
          </View>
        </View>
      </View>
      <View style={{ height: 5 }} />
      <T style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '600', textAlign: 'center' }}>{t('game_budget_pilih')}</T>
      <View style={{ height: 8 }} />
      <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {pilihan.map((m) => {
          const dip = dipilih.some((d) => d.id === m.id);
          return (
            <BouncyTap key={m.id} onTap={() => (dip ? hapus(m) : pilih(m))} style={{ width: kartuW, height: kartuH, marginBottom: 10 }}>
              <View
                style={{
                  flex: 1,
                  padding: 8,
                  borderRadius: 20,
                  borderWidth: 3,
                  borderColor: dip ? W.kuning : 'transparent',
                  backgroundColor: dip ? W.limau : '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <T style={{ fontSize: 38 }}>{m.ikon}</T>
                <T style={{ fontWeight: '800', fontSize: 11 }} numberOfLines={1}>
                  {m.namaId}
                </T>
                <View style={{ height: 3 }} />
                <T style={{ color: W.hijauTua, fontWeight: '800', fontSize: 11 }}>{`Rp ${Math.floor(harga(m) / 1000)}k`}</T>
              </View>
            </BouncyTap>
          );
        })}
      </ScrollView>
      <View style={{ height: 8 }} />
      <Tombol onTap={dipilih.length === 3 ? selesaiRonde : undefined} disabled={dipilih.length !== 3} style={{ alignSelf: 'stretch' }}>
        {`${t('selesai')} (${dipilih.length}/3)`}
      </Tombol>
    </View>
  );
};
