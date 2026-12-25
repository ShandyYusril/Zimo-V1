import React, { useEffect, useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import { t } from '../i18n';
import { W, judul } from '../theme';
import { T } from '../ui';
import { Arena, HasilGame, HudGame, Pop, SampulGame, TINTA } from './desain';
import { TEMA } from './latar';
import { ZimoKarakter } from '../zimo';

type Jenis = 'merah' | 'hijau' | 'ungu' | 'kuning';
type Spec = { huruf: string; warna: string; aksen: string; radius: number; kecepatan: number; nyawa: number; poin: number };
const SPEC: Record<Jenis, Spec> = {
  merah: { huruf: 'A', warna: '#FF5D72', aksen: '#FFC1CA', radius: 24, kecepatan: 76, nyawa: 1, poin: 1 },
  hijau: { huruf: 'B', warna: '#55D68A', aksen: '#B9FFD4', radius: 29, kecepatan: 58, nyawa: 2, poin: 2 },
  ungu: { huruf: 'C', warna: '#9B7BFF', aksen: '#D8CEFF', radius: 20, kecepatan: 104, nyawa: 1, poin: 2 },
  kuning: { huruf: 'D', warna: '#FFCB4D', aksen: '#FFF0B3', radius: 34, kecepatan: 44, nyawa: 3, poin: 3 },
};
const JENIS: Jenis[] = ['merah', 'hijau', 'ungu', 'kuning'];

const Bakteri = ({ jenis, ukuran }: { jenis: Jenis; ukuran: number }) => {
  const sp = SPEC[jenis];
  const r = sp.radius;
  const S = r * 2 + 16;
  const c = S / 2;
  const strokeMuka = '#27304D';
  return (
    <Svg width={ukuran} height={ukuran} viewBox={`0 0 ${S} ${S}`}>
      <Circle cx={c} cy={c} r={r + 5} fill={sp.warna} fillOpacity={0.25} />
      {jenis === 'merah' ? (
        <>
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i * Math.PI) / 4;
            return (
              <Line
                key={i}
                x1={c + Math.cos(a) * (r - 2)}
                y1={c + Math.sin(a) * (r - 2)}
                x2={c + Math.cos(a) * (r + 7)}
                y2={c + Math.sin(a) * (r + 7)}
                stroke={sp.aksen}
                strokeWidth={4}
                strokeLinecap="round"
              />
            );
          })}
          <Circle cx={c} cy={c} r={r} fill={sp.warna} />
          <Circle cx={c - r * 0.62} cy={c + r * 0.45} r={r * 0.22} fill={sp.warna} />
          <Circle cx={c + r * 0.65} cy={c + r * 0.35} r={r * 0.18} fill={sp.warna} />
        </>
      ) : null}
      {jenis === 'hijau' ? (
        <>
          <G transform={`rotate(-10 ${c} ${c})`}>
            <Rect x={c - r * 1.075} y={c - r * 0.6} width={r * 2.15} height={r * 1.2} rx={r * 0.5} fill={sp.warna} />
          </G>
          <Line x1={c - r * 0.72} y1={c + r * 0.35} x2={c - r * 0.42} y2={c + r * 0.35} stroke={sp.aksen} strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" />
          <Line x1={c + r * 0.42} y1={c - r * 0.3} x2={c + r * 0.72} y2={c - r * 0.3} stroke={sp.aksen} strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" />
        </>
      ) : null}
      {jenis === 'ungu' ? (
        <>
          <Circle cx={c} cy={c} r={r} fill={sp.warna} />
          <Path
            d={`M ${c - r * 0.6} ${c + r * 0.1} C ${c - r * 0.1} ${c - r * 0.7}, ${c + r * 0.75} ${c - r * 0.3}, ${c + r * 0.32} ${c + r * 0.5} C ${c - r * 0.05} ${c + r * 0.9}, ${c - r * 0.45} ${c + r * 0.35}, ${c - r * 0.05} ${c + r * 0.05}`}
            fill="none"
            stroke={sp.aksen}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </>
      ) : null}
      {jenis === 'kuning' ? (
        <>
          <Path
            d={`M ${c} ${c - r} C ${c + r * 0.7} ${c - r * 1.05}, ${c + r * 1.05} ${c - r * 0.35}, ${c + r * 0.85} ${c + r * 0.25} C ${c + r * 0.68} ${c + r * 1.02}, ${c - r * 0.25} ${c + r * 1.05}, ${c - r * 0.7} ${c + r * 0.55} C ${c - r * 1.15} ${c + r * 0.05}, ${c - r * 0.75} ${c - r * 0.8}, ${c} ${c - r} Z`}
            fill={sp.warna}
          />
          <Circle cx={c + r * 0.55} cy={c - r * 0.45} r={r * 0.15} fill={sp.aksen} />
        </>
      ) : null}
      <Circle cx={c - r * 0.3} cy={c - r * 0.3} r={r * 0.2} fill={sp.aksen} fillOpacity={0.7} />
      <Rect x={c - r * 0.48} y={c - r * 0.29} width={r * 0.36} height={r * 0.48} rx={r * 0.18} fill="#FFFFFF" />
      <Rect x={c + r * 0.12} y={c - r * 0.29} width={r * 0.36} height={r * 0.48} rx={r * 0.18} fill="#FFFFFF" />
      <Circle cx={c - r * 0.25} cy={c - r * 0.01} r={r * 0.09} fill={strokeMuka} />
      <Circle cx={c + r * 0.25} cy={c - r * 0.01} r={r * 0.09} fill={strokeMuka} />
      <Path
        d={
          jenis === 'kuning'
            ? `M ${c - r * 0.25} ${c + r * 0.32} Q ${c} ${c + r * 0.5} ${c + r * 0.25} ${c + r * 0.32}`
            : `M ${c - r * 0.25} ${c + r * 0.32} Q ${c} ${c + r * 0.18} ${c + r * 0.25} ${c + r * 0.32}`
        }
        fill="none"
        stroke={strokeMuka}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <SvgTextHuruf huruf={sp.huruf} x={c} y={c + r * 0.48 + r * 0.26} size={r * 0.32} />
    </Svg>
  );
};

import { Text as SvgText } from 'react-native-svg';
const SvgTextHuruf = ({ huruf, x, y, size }: { huruf: string; x: number; y: number; size: number }) => (
  <SvgText x={x} y={y} fontSize={size} fontWeight="900" fill="#27304D" fillOpacity={0.75} textAnchor="middle">
    {huruf}
  </SvgText>
);

type B = { jenis: Jenis; x: number; y: number; drift: number; nyawa: number };
type P = { x: number; y: number };

const Blaster = () => (
  <View style={{ width: 30, height: 14, borderRadius: 5, borderWidth: 2, borderColor: '#FFFFFF', backgroundColor: '#B8F1FF', alignItems: 'flex-end', justifyContent: 'center', transform: [{ rotate: '-0.35rad' }] }}>
    <View style={{ width: 8, height: 20, borderRadius: 4, backgroundColor: W.kuning, marginRight: -4 }} />
  </View>
);

const ZimoPenembak = () => (
  <View style={{ width: 96, height: 126, alignItems: 'center', justifyContent: 'flex-end' }}>
    <View style={{ position: 'absolute', bottom: 4, width: 70, height: 14, borderRadius: 30, backgroundColor: 'rgba(255,230,0,0.25)' }} />
    <ZimoKarakter tinggi={104} gambar="zimo_semangat" />
    <View style={{ position: 'absolute', right: 5, bottom: 47 }}>
      <Blaster />
    </View>
  </View>
);

export const GameBakteri = ({ onSelesai }: { onSelesai: () => void }) => {
  const [, setTick] = useState(0);
  const paksa = () => setTick((x) => x + 1);
  const [mulai, setMulai] = useState(false);
  const [habis, setHabis] = useState(false);
  const st = useRef({ bakteri: [] as B[], peluru: [] as P[], lebar: 0, tinggi: 0, posisi: 0, frame: 0, poin: 0, nyawa: 3, combo: 0, gelombang: 1 }).current;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const hidup = useRef(true);
  const arenaRef = useRef<View>(null);
  const kiriArena = useRef(0);

  useEffect(() => {
    hidup.current = true;
    return () => {
      hidup.current = false;
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  const sisa = Math.max(0, 30 - Math.floor((st.frame * 40) / 1000));

  const buatBakteri = (): B => {
    const jenis = JENIS[Math.floor(Math.random() * JENIS.length)];
    const sp = SPEC[jenis];
    const batas = Math.max(1, st.lebar - sp.radius * 2 - 16);
    return { jenis, x: sp.radius + 8 + Math.random() * batas, y: -sp.radius - 8, drift: (Math.random() - 0.5) * 34, nyawa: sp.nyawa };
  };

  const jalan = () => {
    if (!hidup.current || habis || st.tinggi <= 0) return;
    st.frame++;
    if (st.frame % 10 === 0) st.peluru.push({ x: st.posisi, y: st.tinggi - 126 });
    if (st.frame % 15 === 0) st.bakteri.push(buatBakteri());
    if (st.frame > 0 && st.frame % 350 === 0) st.gelombang++;
    for (const p of st.peluru) p.y -= 620 * 0.04;
    for (const b of st.bakteri) {
      const sp = SPEC[b.jenis];
      b.y += sp.kecepatan * (1 + (st.gelombang - 1) * 0.12) * 0.04;
      b.x = Math.min(st.lebar - sp.radius - 8, Math.max(sp.radius + 8, b.x + b.drift * 0.04));
    }
    for (let i = st.peluru.length - 1; i >= 0; i--) if (st.peluru[i].y < -30) st.peluru.splice(i, 1);
    for (let i = st.bakteri.length - 1; i >= 0; i--) {
      if (st.bakteri[i].y > st.tinggi - 92) {
        st.bakteri.splice(i, 1);
        st.nyawa--;
        st.combo = 0;
      }
    }
    for (let bi = st.bakteri.length - 1; bi >= 0; bi--) {
      const b = st.bakteri[bi];
      const sp = SPEC[b.jenis];
      for (let pi = st.peluru.length - 1; pi >= 0; pi--) {
        const p = st.peluru[pi];
        if (Math.abs(b.x - p.x) < sp.radius + 5 && Math.abs(b.y - p.y) < sp.radius + 13) {
          st.peluru.splice(pi, 1);
          b.nyawa--;
          if (b.nyawa <= 0) {
            st.combo++;
            st.poin += sp.poin + Math.min(2, Math.floor(st.combo / 5));
            st.bakteri.splice(bi, 1);
          }
          break;
        }
      }
    }
    const s = Math.max(0, 30 - Math.floor((st.frame * 40) / 1000));
    if (s === 0 || st.nyawa <= 0) {
      setHabis(true);
      return;
    }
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
    if (st.posisi === 0) st.posisi = st.lebar / 2;
    st.frame = 0;
    st.poin = 0;
    st.nyawa = 3;
    st.combo = 0;
    st.gelombang = 1;
    st.bakteri = [];
    st.peluru = [];
    setMulai(true);
  };

  const geser = (pageX: number) => {
    if (!mulai || st.lebar <= 0) return;
    st.posisi = Math.min(Math.max(44, st.lebar - 44), Math.max(44, pageX - kiriArena.current));
    paksa();
  };

  const geserRef = useRef(geser);
  geserRef.current = geser;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => geserRef.current(evt.nativeEvent.pageX),
      onPanResponderMove: (evt) => geserRef.current(evt.nativeEvent.pageX),
    }),
  ).current;

  if (habis) return <HasilGame skor={Math.min(10, Math.max(0, Math.round(st.poin / 3)))} onSelesai={onSelesai} />;

  if (!mulai) {
    return (
      <SampulGame kunci="bakteri" judul={t('game_bakteri_intro')} hint={t('game_bakteri_hint')} tombol={t('game_bakteri_mulai')} ikon="bolt" onMulai={mulaiGame}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 12, paddingVertical: 9, borderRadius: 18, backgroundColor: TEMA.bakteri.gelap }}>
          {JENIS.map((j) => (
            <View key={j} style={{ alignItems: 'center' }}>
              <Bakteri jenis={j} ukuran={46} />
              <T style={{ ...judul(15, '#FFFFFF'), marginTop: 2 }}>{`+${SPEC[j].poin}`}</T>
            </View>
          ))}
        </View>
      </SampulGame>
    );
  }

  const w = st.lebar;
  const h = st.tinggi;
  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <HudGame sisa={sisa} total={30} poin={st.poin} combo={st.combo >= 3 ? st.combo : 0} nyawa={st.nyawa} />
      <Arena
        kunci="bakteri"
        ref={arenaRef}
        onLayout={(e) => {
          st.lebar = e.nativeEvent.layout.width;
          st.tinggi = e.nativeEvent.layout.height;
          if (st.posisi === 0) st.posisi = st.lebar / 2;
          arenaRef.current?.measureInWindow((x) => {
            kiriArena.current = x;
          });
          paksa();
        }}
        {...pan.panHandlers}
      >
        {w > 0 && h > 0 ? (
          <>
            <Pop kunci={st.gelombang} style={{ position: 'absolute', left: 10, top: 10 }}>
              <View style={{ height: 32, paddingHorizontal: 11, borderRadius: 16, borderWidth: 3, borderColor: TINTA, backgroundColor: TEMA.bakteri.terang, justifyContent: 'center' }}>
                <T style={judul(15, TINTA)}>{t('game_bakteri_gelombang', { n: String(st.gelombang) })}</T>
              </View>
            </Pop>
            {st.bakteri.map((b, i) => {
              const sp = SPEC[b.jenis];
              const S = sp.radius * 2 + 16;
              return (
                <View key={i} style={{ position: 'absolute', left: b.x - sp.radius - 8, top: b.y - sp.radius - 8, width: S, height: S }}>
                  <Bakteri jenis={b.jenis} ukuran={S} />
                </View>
              );
            })}
            {st.peluru.map((p, i) => (
              <View key={i} style={{ position: 'absolute', left: p.x - 6, top: p.y - 18, width: 12, height: 28, alignItems: 'center' }}>
                <View style={{ position: 'absolute', top: 2, width: 12, height: 26, borderRadius: 6, backgroundColor: TINTA }} />
                <View style={{ position: 'absolute', top: 5, width: 6, height: 20, borderRadius: 3, backgroundColor: W.kuning }} />
              </View>
            ))}
            <View style={{ position: 'absolute', left: st.posisi - 48, bottom: 3, width: 96, height: 126 }}>
              <ZimoPenembak />
            </View>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 140 }}>
              {st.frame < 110 ? <T style={{ ...judul(15, '#FFFFFF'), textAlign: 'center' }}>{t('game_bakteri_geser')}</T> : null}
            </View>
          </>
        ) : null}
      </Arena>
    </View>
  );
};
