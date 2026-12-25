import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { t } from '../i18n';
import { bunyiKlik, bunyiZimo } from '../services/suara';
import { W, judul } from '../theme';
import type { Makanan } from '../types';
import { T, type IkonNama } from '../ui';
import { Arena, FotoMakanan, HasilGame, HudGame, PapanMisi, Pop, SampulGame, TINTA } from './desain';

const DURASI = 40;
const IKON_KATEGORI: Record<string, IkonNama> = {
  protein: 'egg-alt',
  karbo: 'rice-bowl',
  sayur: 'eco',
  buah: 'apple',
  minuman: 'local-drink',
};

const labelKategori = (k: string): string => {
  const kunci = `kat_${k}`;
  const teks = t(kunci);
  return teks === kunci ? k : teks;
};

type Bubble = { id: number; makanan: Makanan; x: number; y: number; speed: number; ukuran: number };

export const GelembungGizi = ({ daftar, onSelesai }: { daftar: Makanan[]; onSelesai: () => void }) => {
  const [, setTick] = useState(0);
  const paksa = () => setTick((x) => x + 1);
  const [mulai, setMulai] = useState(false);
  const [habis, setHabis] = useState(false);
  const [skorAkhir, setSkorAkhir] = useState(0);
  const daftarRef = useRef(daftar);
  daftarRef.current = daftar;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const umpanTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hidup = useRef(true);
  const st = useRef({
    bubbles: [] as Bubble[],
    w: 0,
    h: 0,
    frame: 0,
    poin: 0,
    combo: 0,
    nyawa: 3,
    target: '',
    targetIdx: 0,
    kategori: [] as string[],
    feedback: null as string | null,
    feedbackBagus: false,
    selesai: false,
    seq: 0,
  }).current;

  useEffect(() => {
    hidup.current = true;
    return () => {
      hidup.current = false;
      if (timer.current) clearInterval(timer.current);
      if (umpanTimer.current) clearTimeout(umpanTimer.current);
    };
  }, []);

  const sisa = Math.max(0, DURASI - Math.floor((st.frame * 40) / 1000));

  const kategoriTersedia = (): string[] => {
    const semua = Array.from(new Set(daftarRef.current.map((m) => m.kategori).filter(Boolean)));
    const cukup = semua.filter((k) => daftarRef.current.filter((m) => m.kategori === k).length >= 2);
    return cukup.length > 0 ? cukup : semua;
  };

  const beriUmpan = (teks: string, bagus: boolean) => {
    st.feedback = teks;
    st.feedbackBagus = bagus;
    if (umpanTimer.current) clearTimeout(umpanTimer.current);
    umpanTimer.current = setTimeout(() => {
      if (!hidup.current) return;
      st.feedback = null;
      paksa();
    }, 950);
  };

  const selesaikan = () => {
    if (st.selesai) return;
    st.selesai = true;
    if (timer.current) clearInterval(timer.current);
    setSkorAkhir(Math.min(10, Math.max(0, Math.round(st.poin / 1.6))));
    setHabis(true);
  };

  const spawn = () => {
    const daftarNow = daftarRef.current;
    if (daftarNow.length === 0 || st.w <= 0 || st.h <= 0) return;
    let makanan: Makanan;
    if (Math.random() < 0.56) {
      const target = daftarNow.filter((m) => m.kategori === st.target);
      makanan = target.length > 0 ? target[Math.floor(Math.random() * target.length)] : daftarNow[Math.floor(Math.random() * daftarNow.length)];
    } else {
      makanan = daftarNow[Math.floor(Math.random() * daftarNow.length)];
    }
    const ukuran = 62 + Math.floor(Math.random() * 12);
    st.bubbles.push({
      id: ++st.seq,
      makanan,
      x: 8 + Math.random() * Math.max(0, st.w - ukuran - 16),
      y: st.h + 14 + Math.random() * 46,
      speed: 46 + Math.random() * 30,
      ukuran,
    });
  };

  const jalan = () => {
    if (!hidup.current || st.selesai || !mulai) return;
    st.frame++;
    const sisaSekarang = Math.max(0, DURASI - Math.floor((st.frame * 40) / 1000));
    if (sisaSekarang <= 0 || st.nyawa <= 0) {
      selesaikan();
      return;
    }
    if (st.frame % 250 === 0 && st.kategori.length > 1) {
      st.targetIdx = (st.targetIdx + 1) % st.kategori.length;
      st.target = st.kategori[st.targetIdx];
      st.bubbles = [];
      st.combo = 0;
      beriUmpan(t('game_gelembung_ganti', { k: labelKategori(st.target) }), true);
    }
    if (st.frame % 13 === 0 && st.bubbles.length < 8) spawn();
    for (const b of st.bubbles) b.y -= b.speed * 0.04;
    st.bubbles = st.bubbles.filter((b) => b.y > -90);
    paksa();
  };

  const jalanRef = useRef(jalan);
  jalanRef.current = jalan;

  useEffect(() => {
    if (!mulai || habis) return;
    timer.current = setInterval(() => jalanRef.current(), 40);
    return () => {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
    };
  }, [mulai, habis]);

  const mulaiGame = () => {
    if (mulai || daftar.length === 0) return;
    const kats = kategoriTersedia();
    if (kats.length === 0) return;
    st.kategori = kats;
    st.targetIdx = 0;
    st.target = kats[0];
    st.bubbles = [];
    st.frame = 0;
    st.poin = 0;
    st.combo = 0;
    st.nyawa = 3;
    st.feedback = null;
    st.selesai = false;
    st.seq = 0;
    setMulai(true);
  };

  const ketuk = (b: Bubble) => {
    if (st.selesai) return;
    st.bubbles = st.bubbles.filter((x) => x.id !== b.id);
    if (b.makanan.kategori === st.target) {
      st.poin++;
      st.combo++;
      bunyiKlik();
      beriUmpan(
        st.combo >= 2 ? t('game_gelembung_combo', { n: String(st.combo) }) : t('game_gelembung_benar'),
        true,
      );
    } else {
      st.combo = 0;
      st.nyawa--;
      bunyiZimo();
      beriUmpan(t('game_gelembung_salah', { k: labelKategori(st.target) }), false);
    }
    paksa();
  };

  if (habis) return <HasilGame skor={skorAkhir} onSelesai={onSelesai} />;

  if (!mulai) {
    return <SampulGame kunci="gelembung" judul={t('game_gelembung_intro')} hint={t('game_gelembung_hint')} tombol={t('game_gelembung_mulai')} ikon="bubble-chart" onMulai={mulaiGame} />;
  }

  const targetLabel = labelKategori(st.target);
  const ikonTarget = IKON_KATEGORI[st.target] ?? 'restaurant';

  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <HudGame sisa={sisa} total={DURASI} poin={st.poin} combo={st.combo} nyawa={st.nyawa} />
      <Pop kunci={st.target}>
        <PapanMisi kunci="gelembung" ikon={ikonTarget} judul={t('game_gelembung_misi', { k: targetLabel })} isi={t('game_gelembung_petunjuk', { k: targetLabel })} />
      </Pop>
      <Arena
        kunci="gelembung"
        onLayout={(e) => {
          st.w = e.nativeEvent.layout.width;
          st.h = e.nativeEvent.layout.height;
          paksa();
        }}
      >
        {st.bubbles.map((b) => {
          const goyang = Math.sin((st.frame + b.id * 19) * 0.055) * 8;
          return (
            <Pressable
              key={b.id}
              onPressIn={() => ketuk(b)}
              style={{
                position: 'absolute',
                left: b.x + goyang,
                top: b.y,
                width: b.ukuran,
                height: b.ukuran,
                borderRadius: b.ukuran / 2,
                backgroundColor: 'rgba(255,255,255,0.35)',
                borderWidth: 2.5,
                borderColor: '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FotoMakanan makanan={b.makanan} ukuran={b.ukuran * 0.76} tepi={2.5} />
              <View pointerEvents="none" style={{ position: 'absolute', top: b.ukuran * 0.08, left: b.ukuran * 0.14, width: b.ukuran * 0.28, height: b.ukuran * 0.14, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.9)', transform: [{ rotate: '-35deg' }] }} />
            </Pressable>
          );
        })}
        {st.feedback != null ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 12, left: 0, right: 0, alignItems: 'center' }}>
            <View style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, borderWidth: 3, borderColor: TINTA, backgroundColor: st.feedbackBagus ? W.kuning : '#FF7B7F' }}>
              <T style={{ ...judul(17, TINTA), textAlign: 'center' }}>{st.feedback}</T>
            </View>
          </View>
        ) : null}
      </Arena>
    </View>
  );
};
