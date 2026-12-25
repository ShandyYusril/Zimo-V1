import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg from 'react-native-svg';

import { t } from '../i18n';
import { bunyiKlik, bunyiZimo } from '../services/suara';
import { W, judul } from '../theme';
import { T } from '../ui';
import { ZimoKarakter } from '../zimo';
import { Arena, HasilGame, HudGame, PapanMisi, Pop, SampulGame, TINTA } from './desain';
import { AsapMarah } from './latar';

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

const WARNA_ASAP = ['#AEB6C6', '#C2C9D6', '#D5DAE4'];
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
  return (
    <View style={{ width: ukuran, height: ukuran * 0.76, opacity: tebal && hp < maxHp ? 0.8 : 1 }}>
      <Svg width={ukuran} height={ukuran * 0.76} viewBox="-48 -34 94 56">
        <AsapMarah x={0} y={0} warna={segar ? '#7BE08F' : tebal ? '#8E63D9' : warna} ramah={segar} />
      </Svg>
      {tebal && hp > 1 ? (
        <View style={{ position: 'absolute', right: 0, top: -4, width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: TINTA, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ ...judul(12, TINTA) }}>{hp}</T>
        </View>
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
      beriUmpan(t('game_asap_segar'), '#4E7A12');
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
    return (
      <SampulGame
        kunci="asap"
        judul={t('game_asap_intro')}
        hint={t('game_asap_hint')}
        tombol={t('game_asap_mulai')}
        ikon="smoke-free"
        onMulai={mulaiGame}
        info={[
          { ikon: 'touch-app', teks: t('game_asap_fitur_1') },
          { ikon: 'local-fire-department', teks: t('game_asap_fitur_2') },
          { ikon: 'eco', teks: t('game_asap_fitur_3') },
        ]}
      />
    );
  }

  const detak = (Math.sin(st.frame * 0.14) + 1) / 2;

  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <HudGame sisa={sisa} total={DURASI} poin={st.poin} combo={st.combo} nyawa={st.nyawa} />
      <PapanMisi
        kunci="asap"
        ikon="air"
        judul={t('game_asap_misi')}
        isi={t('game_asap_petunjuk')}
        kanan={
          umpan != null ? (
            <Pop kunci={umpan.teks}>
              <View style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12, borderWidth: 2, borderColor: TINTA, backgroundColor: '#FFFFFF' }}>
                <T style={judul(13, umpan.warna)}>{umpan.teks}</T>
              </View>
            </Pop>
          ) : null
        }
      />
      <Arena
        kunci="asap"
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          st.w = width;
          st.h = height;
        }}
      >
          <View pointerEvents="none" style={{ position: 'absolute', left: 8, bottom: 8, width: 128, height: 128, borderRadius: 64, borderWidth: 3, borderColor: `rgba(255,230,0,${0.3 + detak * 0.3})`, backgroundColor: `rgba(255,230,0,${0.05 + detak * 0.05})` }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 12, bottom: 5, width: 112, height: 112, borderRadius: 56, borderWidth: 2, borderColor: 'rgba(121,232,255,0.35)' }} />
          <View style={{ position: 'absolute', left: 19, bottom: 2 + Math.sin(st.frame * 0.1) * 2 }}>
            <ZimoKarakter tinggi={108} gambar={st.nyawa > 1 ? 'zimo_semangat' : 'zimo_kaget'} />
          </View>
          {st.awan.map((a) => (
            <Pressable
              key={a.id}
              onPressIn={() => ketuk(a)}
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
                <T style={{ ...judul(20, e.warna), textShadowColor: TINTA, textShadowRadius: 4 }}>{e.teks}</T>
              </View>
            );
          })}
          {st.poin === 0 && st.frame < 180 ? (
            <View pointerEvents="none" style={{ position: 'absolute', right: 12, top: 12, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, borderWidth: 2, borderColor: TINTA, backgroundColor: '#FFFFFF' }}>
              <T style={{ color: TINTA, fontWeight: '700', fontSize: 12 }}>{t('game_asap_mulai_petunjuk')}</T>
            </View>
          ) : null}
      </Arena>
    </View>
  );
};
