import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { t } from '../i18n';
import { bunyiKlik, bunyiZimo } from '../services/suara';
import { W, judul } from '../theme';
import type { Makanan } from '../types';
import { T, Tombol, type IkonNama } from '../ui';
import { HasilGame } from '../widgets';
import { ZimoInteraktif } from '../zimo';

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
    const gelembung = (ikon: string, kiri: number | undefined, kanan: number | undefined, atas: number | undefined, bawah: number | undefined) => (
      <View style={{ position: 'absolute', left: kiri, right: kanan, top: atas, bottom: bawah, width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ fontSize: 27 }}>{ikon}</T>
      </View>
    );
    return (
      <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
        <ScrollView>
          <View style={{ alignItems: 'center' }}>
            <View style={{ height: 4 }} />
            <View style={{ width: 176, height: 176, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ position: 'absolute', width: 176, height: 176, borderRadius: 88, backgroundColor: '#123B5C' }} />
              <View style={{ position: 'absolute', width: 132, height: 132, borderRadius: 66, backgroundColor: 'rgba(121,232,255,0.12)' }} />
              {gelembung('🥦', 8, undefined, 24, undefined)}
              {gelembung('🍎', undefined, 6, 18, undefined)}
              {gelembung('🥚', undefined, 16, undefined, 16)}
              <ZimoInteraktif tinggi={140} mode="panggung" />
            </View>
            <View style={{ height: 4 }} />
            <T style={{ ...judul(26, W.kuning), textAlign: 'center' }}>{t('game_gelembung')}</T>
            <View style={{ height: 6 }} />
            <T style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'center' }}>{t('game_gelembung_intro')}</T>
            <View style={{ height: 7 }} />
            <T style={{ color: 'rgba(255,255,255,0.86)', fontSize: 12.5, lineHeight: 18.1, fontWeight: '600', textAlign: 'center' }}>{t('game_gelembung_hint')}</T>
          </View>
        </ScrollView>
        <Tombol onTap={mulaiGame} warna={W.kuning} warnaTeks={W.hijauTua} ikon="bubble-chart" style={{ alignSelf: 'stretch' }}>
          {t('game_gelembung_mulai')}
        </Tombol>
      </View>
    );
  }

  const targetLabel = labelKategori(st.target);
  const ikonTarget = IKON_KATEGORI[st.target] ?? 'restaurant';

  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)' }}>
          <MaterialIcons name="timer" size={17} color={sisa <= 8 ? W.kuning : '#FFFFFF'} />
          <View style={{ width: 4 }} />
          <T style={{ color: sisa <= 8 ? W.kuning : '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{String(sisa)}</T>
        </View>
        <View style={{ width: 8 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)' }}>
          <MaterialIcons name="star" size={16} color={W.kuning} />
          <View style={{ width: 4 }} />
          <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{String(st.poin)}</T>
        </View>
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row' }}>
          {[0, 1, 2].map((i) => (
            <T key={i} style={{ fontSize: 20, color: i < st.nyawa ? W.merah : 'rgba(255,255,255,0.24)', marginLeft: 3 }}>♥</T>
          ))}
        </View>
      </View>
      <View style={{ height: 8 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.14)' }}>
        <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: W.kuning, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name={ikonTarget} size={25} color={W.hijauTua} />
        </View>
        <View style={{ width: 9 }} />
        <View style={{ flex: 1 }}>
          <T style={{ color: W.kuning, fontWeight: '900', fontSize: 14 }}>{t('game_gelembung_misi', { k: targetLabel })}</T>
          <T style={{ color: 'rgba(255,255,255,0.78)', fontSize: 10.5, fontWeight: '600', marginTop: 1 }}>{t('game_gelembung_petunjuk', { k: targetLabel })}</T>
        </View>
      </View>
      <View style={{ height: 8 }} />
      <View
        style={{ flex: 1, borderRadius: 26, overflow: 'hidden', backgroundColor: '#123B5C' }}
        onLayout={(e) => {
          st.w = e.nativeEvent.layout.width;
          st.h = e.nativeEvent.layout.height;
          paksa();
        }}
      >
        <View pointerEvents="none" style={{ position: 'absolute', left: -40, top: -30, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(121,232,255,0.08)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', right: -50, bottom: -40, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,230,0,0.06)' }} />
        {st.bubbles.map((b) => {
          const goyang = Math.sin((st.frame + b.id * 19) * 0.055) * 8;
          return (
            <Pressable
              key={b.id}
              onPress={() => ketuk(b)}
              style={{
                position: 'absolute',
                left: b.x + goyang,
                top: b.y,
                width: b.ukuran,
                height: b.ukuran,
                borderRadius: b.ukuran / 2,
                backgroundColor: 'rgba(255,255,255,0.16)',
                borderWidth: 2,
                borderColor: 'rgba(255,255,255,0.68)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View pointerEvents="none" style={{ position: 'absolute', top: b.ukuran * 0.16, left: b.ukuran * 0.2, width: b.ukuran * 0.22, height: b.ukuran * 0.12, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.65)', transform: [{ rotate: '-25deg' }] }} />
              <T style={{ fontSize: b.ukuran * 0.5, lineHeight: b.ukuran * 0.64 }}>{b.makanan.ikon || '🍽️'}</T>
            </Pressable>
          );
        })}
        {st.feedback != null ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 12, left: 0, right: 0, alignItems: 'center' }}>
            <View style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, backgroundColor: st.feedbackBagus ? W.hijau : W.merah }}>
              <T style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13, textAlign: 'center' }}>{st.feedback}</T>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
};
