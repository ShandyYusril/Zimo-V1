import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';

import { t } from '../i18n';
import { bunyiKlik, bunyiZimo } from '../services/suara';
import { W, judul } from '../theme';
import { T, Tombol } from '../ui';
import { HasilGame } from '../widgets';
import { ZimoKarakter, ZimoInteraktif } from '../zimo';

const DURASI = 32;

type JenisAwan = 'biasa' | 'tebal' | 'segar';
type Awan = {
  id: number;
  x: number;
  y: number;
  ukuran: number;
  kecepatan: number;
  fase: number;
  warna: string;
  jenis: JenisAwan;
  hp: number;
  maxHp: number;
};
type Efek = { id: number; x: number; y: number; teks: string; warna: string; umur: number };

const WARNA_ASAP = ['#66707F', '#7A8494', '#8B94A3'];
const BINTANG = [
  [0.08, 0.12], [0.22, 0.3], [0.36, 0.08], [0.5, 0.24], [0.64, 0.1], [0.78, 0.32], [0.9, 0.14],
  [0.15, 0.56], [0.44, 0.46], [0.72, 0.54], [0.86, 0.7], [0.06, 0.78], [0.56, 0.76], [0.3, 0.66],
];

const AwanAsap = ({
  ukuran,
  warna,
  jenis,
  hp,
  maxHp,
}: {
  ukuran: number;
  warna: string;
  jenis: JenisAwan;
  hp: number;
  maxHp: number;
}) => {
  const segar = jenis === 'segar';
  const tebal = jenis === 'tebal';
  const dasar = segar ? '#4FB77A' : tebal ? '#44365F' : warna;
  const wajah = segar ? '#1E6B45' : tebal ? '#1B1230' : '#27304D';
  const tinggi = ukuran * 0.76;
  const kiri = ukuran * 0.62;
  const tengah = ukuran * 0.78;
  const rusak = tebal && hp < maxHp;
  return (
    <View style={{ width: ukuran, height: tinggi, opacity: rusak ? 0.82 : 1 }}>
      {tebal ? (
        <View style={{ position: 'absolute', left: -5, top: 2, width: ukuran + 10, height: tinggi + 8, borderRadius: ukuran * 0.42, backgroundColor: 'rgba(129,80,220,0.22)' }} />
      ) : null}
      <View style={{ position: 'absolute', left: 0, bottom: 0, width: kiri, height: ukuran * 0.5, borderRadius: ukuran * 0.28, backgroundColor: dasar }} />
      <View style={{ position: 'absolute', left: ukuran * 0.2, bottom: ukuran * 0.1, width: tengah, height: ukuran * 0.58, borderRadius: ukuran * 0.3, backgroundColor: dasar }} />
      <View style={{ position: 'absolute', right: 0, bottom: 0, width: ukuran * 0.55, height: ukuran * 0.44, borderRadius: ukuran * 0.24, backgroundColor: dasar }} />
      {tebal ? (
        <>
          <View style={{ position: 'absolute', left: ukuran * 0.2, top: -ukuran * 0.04, width: ukuran * 0.16, height: ukuran * 0.2, borderRadius: ukuran * 0.08, backgroundColor: '#44365F', transform: [{ rotate: '-24deg' }] }} />
          <View style={{ position: 'absolute', right: ukuran * 0.18, top: -ukuran * 0.04, width: ukuran * 0.16, height: ukuran * 0.2, borderRadius: ukuran * 0.08, backgroundColor: '#44365F', transform: [{ rotate: '24deg' }] }} />
        </>
      ) : null}
      {segar ? (
        <View style={{ position: 'absolute', left: ukuran * 0.42, top: -ukuran * 0.06, width: ukuran * 0.22, height: ukuran * 0.12, borderRadius: ukuran * 0.08, backgroundColor: '#8FE05A', transform: [{ rotate: '-24deg' }] }} />
      ) : null}
      <View style={{ position: 'absolute', left: ukuran * 0.31, bottom: ukuran * 0.32, width: ukuran * 0.12, height: ukuran * 0.12, borderRadius: ukuran * 0.06, backgroundColor: '#FFFFFF' }} />
      <View style={{ position: 'absolute', right: ukuran * 0.23, bottom: ukuran * 0.32, width: ukuran * 0.12, height: ukuran * 0.12, borderRadius: ukuran * 0.06, backgroundColor: '#FFFFFF' }} />
      <View style={{ position: 'absolute', left: ukuran * 0.35, bottom: ukuran * 0.34, width: ukuran * 0.055, height: ukuran * 0.055, borderRadius: ukuran * 0.03, backgroundColor: wajah }} />
      <View style={{ position: 'absolute', right: ukuran * 0.27, bottom: ukuran * 0.34, width: ukuran * 0.055, height: ukuran * 0.055, borderRadius: ukuran * 0.03, backgroundColor: wajah }} />
      {tebal ? (
        <>
          <View style={{ position: 'absolute', left: ukuran * 0.28, bottom: ukuran * 0.45, width: ukuran * 0.18, height: ukuran * 0.045, borderRadius: 99, backgroundColor: wajah, transform: [{ rotate: '18deg' }] }} />
          <View style={{ position: 'absolute', right: ukuran * 0.22, bottom: ukuran * 0.45, width: ukuran * 0.18, height: ukuran * 0.045, borderRadius: 99, backgroundColor: wajah, transform: [{ rotate: '-18deg' }] }} />
        </>
      ) : null}
      {segar ? (
        <View style={{ position: 'absolute', left: ukuran * 0.39, bottom: ukuran * 0.19, width: ukuran * 0.19, height: ukuran * 0.085, borderRadius: ukuran * 0.06, backgroundColor: wajah }} />
      ) : (
        <View style={{ position: 'absolute', left: ukuran * 0.4, bottom: ukuran * 0.19, width: ukuran * 0.16, height: ukuran * 0.045, borderRadius: 99, backgroundColor: wajah, transform: [{ rotate: tebal ? '-14deg' : '8deg' }] }} />
      )}
      {tebal && hp > 1 ? (
        <View style={{ position: 'absolute', right: 3, top: 1, width: 15, height: 15, borderRadius: 8, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ color: '#44365F', fontWeight: '900', fontSize: 9 }}>{hp}</T>
        </View>
      ) : null}
      {segar ? (
        <T style={{ position: 'absolute', right: 0, top: -2, fontSize: 13 }}>✨</T>
      ) : null}
    </View>
  );
};

export const AsapRokok = ({ onSelesai }: { onSelesai: () => void }) => {
  const [, setTick] = useState(0);
  const paksa = () => setTick((x) => x + 1);
  const [mulai, setMulai] = useState(false);
  const [habis, setHabis] = useState(false);
  const [skorAkhir, setSkorAkhir] = useState(0);
  const [umpan, setUmpan] = useState<{ teks: string; warna: string } | null>(null);
  const umpanTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const hidup = useRef(true);
  const st = useRef({
    awan: [] as Awan[],
    efek: [] as Efek[],
    w: 0,
    h: 0,
    frame: 0,
    poin: 0,
    nyawa: 3,
    combo: 0,
    comboTimer: 0,
    seq: 0,
    selesai: false,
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

  const beriUmpan = (teks: string, warna: string = W.hijauTua) => {
    setUmpan({ teks, warna });
    if (umpanTimer.current) clearTimeout(umpanTimer.current);
    umpanTimer.current = setTimeout(() => {
      if (hidup.current) setUmpan(null);
    }, 900);
  };

  const tambahEfek = (x: number, y: number, teks: string, warna: string) => {
    st.efek.push({ id: ++st.seq, x, y, teks, warna, umur: 0 });
    if (st.efek.length > 16) st.efek.shift();
  };

  const selesaikan = () => {
    if (st.selesai) return;
    st.selesai = true;
    if (timer.current) clearInterval(timer.current);
    setSkorAkhir(Math.min(10, Math.max(0, Math.round(st.poin / 2.5))));
    setHabis(true);
  };

  const spawn = () => {
    if (st.w <= 0 || st.h <= 0 || st.awan.length >= 8) return;
    const roll = Math.random();
    const jenis: JenisAwan = roll < 0.12 ? 'segar' : roll < 0.34 ? 'tebal' : 'biasa';
    const ukuran = jenis === 'tebal' ? 56 + Math.random() * 14 : jenis === 'segar' ? 38 + Math.random() * 8 : 42 + Math.random() * 14;
    const hp = jenis === 'tebal' ? 2 : 1;
    st.awan.push({
      id: ++st.seq,
      x: st.w + ukuran * 0.4,
      y: 10 + Math.random() * Math.max(1, st.h - ukuran - 58),
      ukuran,
      kecepatan:
        (jenis === 'tebal' ? 22 + Math.random() * 10 : jenis === 'segar' ? 40 + Math.random() * 14 : 31 + Math.random() * 17) +
        Math.min(16, st.frame / 160),
      fase: Math.random() * 6,
      warna: WARNA_ASAP[Math.floor(Math.random() * WARNA_ASAP.length)],
      jenis,
      hp,
      maxHp: hp,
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
    const jeda = Math.max(9, 16 - Math.floor(st.frame / 340));
    if (st.frame % jeda === 0) spawn();

    if (st.comboTimer > 0) {
      st.comboTimer--;
      if (st.comboTimer === 0) st.combo = 0;
    }

    for (const a of st.awan) {
      a.x -= a.kecepatan * 0.04;
      a.y += Math.sin(st.frame * 0.07 + a.fase) * 0.38;
    }
    for (let i = st.awan.length - 1; i >= 0; i--) {
      const a = st.awan[i];
      if (a.x < 62) {
        st.awan.splice(i, 1);
        if (a.jenis === 'segar') continue;
        st.nyawa--;
        st.combo = 0;
        st.comboTimer = 0;
        bunyiZimo();
        beriUmpan(t('game_asap_lolos'), W.merahTua);
        tambahEfek(a.x + 18, a.y + 10, '💨', '#FFB3B3');
        if (st.nyawa <= 0) {
          selesaikan();
          return;
        }
      }
    }

    for (const e of st.efek) e.umur++;
    st.efek = st.efek.filter((e) => e.umur < 30);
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
    if (mulai) return;
    st.awan = [];
    st.efek = [];
    st.frame = 0;
    st.poin = 0;
    st.nyawa = 3;
    st.combo = 0;
    st.comboTimer = 0;
    st.seq = 0;
    st.selesai = false;
    setUmpan(null);
    setMulai(true);
  };

  const ketuk = (a: Awan) => {
    if (st.selesai) return;
    if (a.jenis === 'segar') {
      st.awan = st.awan.filter((x) => x.id !== a.id);
      st.poin += 2;
      st.nyawa = Math.min(3, st.nyawa + 1);
      st.combo++;
      st.comboTimer = 110;
      bunyiKlik();
      tambahEfek(a.x, a.y, '💚 +1', '#9BF7B4');
      beriUmpan(t('game_asap_segar'), W.hijauTua);
      paksa();
      return;
    }
    a.hp--;
    if (a.hp > 0) {
      bunyiKlik();
      tambahEfek(a.x + a.ukuran * 0.3, a.y, '1/2', '#FFE600');
      paksa();
      return;
    }
    st.awan = st.awan.filter((x) => x.id !== a.id);
    st.combo++;
    st.comboTimer = 110;
    const bonus = Math.min(3, Math.floor(st.combo / 5));
    const dapat = (a.jenis === 'tebal' ? 2 : 1) + bonus;
    st.poin += dapat;
    bunyiKlik();
    tambahEfek(a.x + a.ukuran * 0.22, a.y, `+${dapat}`, '#FFE600');
    if (st.combo >= 3) beriUmpan(t('game_asap_combo', { n: String(st.combo) }), '#B26A00');
    paksa();
  };

  if (habis) return <HasilGame skor={skorAkhir} onSelesai={onSelesai} />;

  if (!mulai) {
    const fitur = (ikon: any, teks: string, warna: string) => (
      <View style={{ flex: 1, alignItems: 'center', marginHorizontal: 4 }}>
        <View style={{ width: 38, height: 38, borderRadius: 14, backgroundColor: warna, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name={ikon} size={22} color={W.hijauTua} />
        </View>
        <View style={{ height: 5 }} />
        <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 10, textAlign: 'center', lineHeight: 13.5 }}>{teks}</T>
      </View>
    );
    return (
      <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
        <ScrollView>
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 184, height: 184, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ position: 'absolute', width: 184, height: 184, borderRadius: 92, backgroundColor: '#16263B' }} />
              <View style={{ position: 'absolute', width: 146, height: 146, borderRadius: 73, backgroundColor: 'rgba(121,232,255,0.1)' }} />
              <View style={{ position: 'absolute', left: 14, top: 32, width: 54, height: 40, borderRadius: 22, backgroundColor: '#6E7788' }}>
                <View style={{ position: 'absolute', left: 12, top: 13, width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFFFFF' }} />
                <View style={{ position: 'absolute', right: 12, top: 13, width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFFFFF' }} />
              </View>
              <View style={{ position: 'absolute', right: 18, top: 22, width: 44, height: 34, borderRadius: 18, backgroundColor: '#44365F' }}>
                <View style={{ position: 'absolute', left: 10, top: 11, width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' }} />
                <View style={{ position: 'absolute', right: 10, top: 11, width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' }} />
              </View>
              <View style={{ position: 'absolute', right: 34, bottom: 22, width: 34, height: 28, borderRadius: 15, backgroundColor: '#4FB77A' }}>
                <View style={{ position: 'absolute', left: 8, top: 10, width: 5, height: 5, borderRadius: 3, backgroundColor: '#FFFFFF' }} />
                <View style={{ position: 'absolute', right: 8, top: 10, width: 5, height: 5, borderRadius: 3, backgroundColor: '#FFFFFF' }} />
              </View>
              <ZimoInteraktif tinggi={134} mode="panggung" />
            </View>
            <View style={{ height: 2 }} />
            <T style={{ ...judul(27, W.kuning), textAlign: 'center' }}>{t('game_asap')}</T>
            <View style={{ height: 5 }} />
            <T style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'center' }}>{t('game_asap_intro')}</T>
            <View style={{ height: 7 }} />
            <T style={{ color: 'rgba(255,255,255,0.86)', fontSize: 12, lineHeight: 17.5, fontWeight: '600', textAlign: 'center' }}>{t('game_asap_hint')}</T>
            <View style={{ height: 12 }} />
            <View style={{ flexDirection: 'row', alignSelf: 'stretch' }}>
              {fitur('touch-app', t('game_asap_fitur_1'), W.kuning)}
              {fitur('local-fire-department', t('game_asap_fitur_2'), '#FFB36B')}
              {fitur('eco', t('game_asap_fitur_3'), '#9BF7B4')}
            </View>
          </View>
        </ScrollView>
        <Tombol onTap={mulaiGame} warna={W.kuning} warnaTeks={W.hijauTua} ikon="smoke-free" style={{ alignSelf: 'stretch' }}>
          {t('game_asap_mulai')}
        </Tombol>
      </View>
    );
  }

  const denahKota = [0.1, 0.18, 0.26, 0.36, 0.48, 0.58, 0.7, 0.8, 0.9];
  const detak = (Math.sin(st.frame * 0.14) + 1) / 2;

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
        {st.combo >= 2 ? (
          <>
            <View style={{ width: 8 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20, backgroundColor: W.kuning }}>
              <T style={{ fontSize: 13 }}>🔥</T>
              <View style={{ width: 3 }} />
              <T style={{ color: W.hijauTua, fontWeight: '900', fontSize: 12 }}>{`x${st.combo}`}</T>
            </View>
          </>
        ) : null}
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row' }}>
          {[0, 1, 2].map((i) => (
            <MaterialIcons key={i} name="favorite" size={20} color={i < st.nyawa ? '#FF6B7A' : 'rgba(255,255,255,0.24)'} style={{ marginLeft: 3 }} />
          ))}
        </View>
      </View>
      <View style={{ height: 8 }} />
      <View style={{ height: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
        <View style={{ width: `${(sisa / DURASI) * 100}%`, height: '100%', borderRadius: 99, backgroundColor: sisa <= 8 ? W.merah : W.kuning }} />
      </View>
      <View style={{ height: 8 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.14)' }}>
        <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: W.kuning, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name="air" size={25} color={W.hijauTua} />
        </View>
        <View style={{ width: 9 }} />
        <View style={{ flex: 1 }}>
          <T style={{ color: W.kuning, fontWeight: '900', fontSize: 14 }}>{t('game_asap_misi')}</T>
          <T style={{ color: 'rgba(255,255,255,0.78)', fontSize: 10.5, fontWeight: '600', marginTop: 1 }}>{t('game_asap_petunjuk')}</T>
        </View>
        {umpan != null ? (
          <View style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12, backgroundColor: '#FFFFFF' }}>
            <T style={{ color: umpan.warna, fontWeight: '900', fontSize: 10 }}>{umpan.teks}</T>
          </View>
        ) : null}
      </View>
      <View style={{ height: 8 }} />
      <View
        style={{ flex: 1, borderRadius: 26, overflow: 'hidden' }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          st.w = width;
          st.h = height;
        }}
      >
        <LinearGradient colors={['#0C1C2E', '#19364F', '#2A4A63']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ flex: 1 }}>
          {BINTANG.map(([bx, by], i) => (
            <View
              key={i}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: `${bx * 100}%`,
                top: `${by * 100}%`,
                width: i % 3 === 0 ? 3 : 2,
                height: i % 3 === 0 ? 3 : 2,
                borderRadius: 2,
                backgroundColor: '#FFFFFF',
                opacity: 0.25 + ((Math.sin(st.frame * 0.06 + i) + 1) / 2) * 0.55,
              }}
            />
          ))}
          <View pointerEvents="none" style={{ position: 'absolute', right: 24, top: 18, width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFE9A8', opacity: 0.9 }} />
          <View pointerEvents="none" style={{ position: 'absolute', right: 12, top: 6, width: 58, height: 58, borderRadius: 29, backgroundColor: 'rgba(255,233,168,0.12)' }} />
          {denahKota.map((x, i) => {
            const tinggiGedung = 38 + ((i * 17) % 46);
            return (
              <View key={i} pointerEvents="none" style={{ position: 'absolute', left: `${x * 100}%`, bottom: 0, width: 26, height: tinggiGedung, backgroundColor: '#0A1625', borderTopLeftRadius: 3, borderTopRightRadius: 3 }}>
                <View style={{ position: 'absolute', left: 6, top: 8, width: 5, height: 5, backgroundColor: i % 2 === 0 ? 'rgba(255,230,0,0.45)' : 'rgba(255,255,255,0.12)' }} />
                <View style={{ position: 'absolute', left: 15, top: 18, width: 5, height: 5, backgroundColor: i % 3 === 0 ? 'rgba(255,230,0,0.35)' : 'rgba(255,255,255,0.1)' }} />
                <View style={{ position: 'absolute', left: 6, top: 29, width: 5, height: 5, backgroundColor: 'rgba(255,255,255,0.1)' }} />
              </View>
            );
          })}
          <LinearGradient pointerEvents="none" colors={['transparent', 'rgba(105,115,130,0.45)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 78 }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 34, backgroundColor: '#101C2A' }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 8, bottom: 8, width: 128, height: 128, borderRadius: 64, borderWidth: 3, borderColor: `rgba(255,230,0,${0.3 + detak * 0.3})`, backgroundColor: `rgba(255,230,0,${0.05 + detak * 0.05})` }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 12, bottom: 5, width: 112, height: 112, borderRadius: 56, borderWidth: 2, borderColor: 'rgba(121,232,255,0.35)' }} />
          <View style={{ position: 'absolute', left: 19, bottom: 2 + Math.sin(st.frame * 0.1) * 2 }}>
            <ZimoKarakter tinggi={108} gambar={st.nyawa > 1 ? 'zimo_semangat' : 'zimo_kaget'} />
          </View>
          <View pointerEvents="none" style={{ position: 'absolute', left: 8, top: 8, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.12)' }}>
            <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 9.5 }}>{t('game_asap_udara')}</T>
          </View>
          {st.awan.map((a) => (
            <Pressable
              key={a.id}
              onPress={() => ketuk(a)}
              hitSlop={8}
              style={{ position: 'absolute', left: a.x, top: a.y, transform: [{ scale: a.jenis === 'tebal' && a.hp < a.maxHp ? 0.9 : 1 }] }}
            >
              <AwanAsap ukuran={a.ukuran} warna={a.warna} jenis={a.jenis} hp={a.hp} maxHp={a.maxHp} />
            </Pressable>
          ))}
          {st.efek.map((e) => {
            const maju = e.umur / 30;
            return (
              <View key={e.id} pointerEvents="none" style={{ position: 'absolute', left: e.x, top: e.y - maju * 26, opacity: 1 - maju * maju, transform: [{ scale: 1 + (1 - maju) * 0.12 }] }}>
                <T style={{ color: e.warna, fontWeight: '900', fontSize: 14, textShadowColor: 'rgba(0,0,0,0.55)', textShadowRadius: 3 }}>{e.teks}</T>
              </View>
            );
          })}
          {st.poin === 0 && st.frame < 180 ? (
            <View pointerEvents="none" style={{ position: 'absolute', right: 12, top: 12, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.16)' }}>
              <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 10.5 }}>{t('game_asap_mulai_petunjuk')}</T>
            </View>
          ) : null}
        </LinearGradient>
      </View>
    </View>
  );
};
