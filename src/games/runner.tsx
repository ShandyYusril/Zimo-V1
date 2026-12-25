import React, { useEffect, useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Svg, { Circle, Defs, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

import { t } from '../i18n';
import { bunyiZimo } from '../services/suara';
import { W, judul } from '../theme';
import { T } from '../ui';
import { ZimoKarakter } from '../zimo';
import { Arena, HasilGame, HudGame, SampulGame, TINTA, TombolArcade } from './desain';

type Jenis = 'apel' | 'wortel' | 'air' | 'koin' | 'perisai' | 'soda' | 'bakteri' | 'peti';
type Item = { jenis: Jenis; jalur: number; kecepatan: number; y: number };
const IKON: Record<Jenis, string> = { apel: '🍎', wortel: '🥕', air: '💧', koin: '🪙', perisai: '🛡️', soda: '🥤', bakteri: '🦠', peti: '📦' };
const baik = (j: Jenis) => j === 'apel' || j === 'wortel' || j === 'air' || j === 'koin' || j === 'perisai';
const rintangan = (j: Jenis) => j === 'soda' || j === 'bakteri' || j === 'peti';

export const ZimoRunner = ({ onSelesai }: { onSelesai: () => void }) => {
  const [, setTick] = useState(0);
  const paksa = () => setTick((x) => x + 1);
  const [mulai, setMulai] = useState(false);
  const [habis, setHabis] = useState(false);
  const st = useRef({ item: [] as Item[], lebar: 0, tinggi: 0, jalur: 1, frame: 0, poin: 0, nyawa: 3, melompat: false, combo: 0, tameng: 0 }).current;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const lompatTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hidup = useRef(true);

  useEffect(() => {
    hidup.current = true;
    return () => {
      hidup.current = false;
      if (timer.current) clearInterval(timer.current);
      if (lompatTimer.current) clearTimeout(lompatTimer.current);
    };
  }, []);

  const sisa = Math.max(0, 30 - Math.floor((st.frame * 40) / 1000));

  const jalan = () => {
    if (!hidup.current || habis || st.tinggi <= 0) return;
    st.frame++;
    if (st.tameng > 0) st.tameng--;
    if (st.frame % 12 === 0) {
      const roll = Math.floor(Math.random() * 100);
      const jenis: Jenis =
        roll < 26 ? 'apel' : roll < 44 ? 'wortel' : roll < 55 ? 'air' : roll < 64 ? 'koin' : roll < 73 ? 'perisai' : roll < 83 ? 'soda' : roll < 92 ? 'bakteri' : 'peti';
      st.item.push({ jenis, jalur: Math.floor(Math.random() * 3), kecepatan: 112 + Math.min(80, st.frame / 120), y: -58 });
    }
    for (const it of st.item) it.y += it.kecepatan * 0.04;
    for (let i = st.item.length - 1; i >= 0; i--) {
      const it = st.item[i];
      if (it.y > st.tinggi - 132 && it.y < st.tinggi - 60 && it.jalur === st.jalur) {
        st.item.splice(i, 1);
        if (baik(it.jenis)) {
          st.combo++;
          if (it.jenis === 'perisai') {
            st.tameng = 120;
          } else {
            st.poin += (it.jenis === 'koin' ? 2 : 1) + Math.min(2, Math.floor(st.combo / 5));
          }
        } else if (!st.melompat || !rintangan(it.jenis)) {
          if (st.tameng > 0) {
            st.tameng = 0;
          } else {
            st.combo = 0;
            st.nyawa--;
          }
        }
      } else if (it.y > st.tinggi + 60) {
        st.item.splice(i, 1);
      }
    }
    const s = Math.max(0, 30 - Math.floor((st.frame * 40) / 1000));
    if (s === 0 || st.nyawa <= 0) {
      setHabis(true);
      return;
    }
    paksa();
  };

  // Simpan fungsi terbaru supaya interval selalu memakai state terkini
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
    st.frame = 0;
    st.poin = 0;
    st.nyawa = 3;
    st.jalur = 1;
    st.melompat = false;
    st.combo = 0;
    st.tameng = 0;
    st.item = [];
    setMulai(true);
  };

  const pindahJalur = (arah: number) => {
    if (!mulai || arah === 0) return;
    bunyiZimo();
    st.jalur = Math.min(2, Math.max(0, st.jalur + Math.sign(arah)));
    paksa();
  };

  const lompat = () => {
    if (!mulai || st.melompat || habis) return;
    bunyiZimo();
    st.melompat = true;
    paksa();
    if (lompatTimer.current) clearTimeout(lompatTimer.current);
    lompatTimer.current = setTimeout(() => {
      if (!hidup.current) return;
      st.melompat = false;
      paksa();
    }, 720);
  };

  const pindahRef = useRef(pindahJalur);
  pindahRef.current = pindahJalur;
  const lompatRef = useRef(lompat);
  lompatRef.current = lompat;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.vx) > 0.08) pindahRef.current(g.vx);
        else if (g.vy < -0.05) lompatRef.current();
      },
    }),
  ).current;

  const posisiX = (jalur: number, y?: number) => {
    const d = y == null ? 1 : Math.min(1, Math.max(0, y / Math.max(1, st.tinggi)));
    const kiri = st.lebar * (0.4 - 0.52 * d);
    const kanan = st.lebar * (0.6 + 0.52 * d);
    return kiri + ((jalur + 0.5) / 3) * (kanan - kiri);
  };

  if (habis) return <HasilGame skor={Math.min(10, Math.max(0, Math.round(st.poin / 3)))} onSelesai={onSelesai} />;

  if (!mulai) {
    return <SampulGame kunci="runner" judul={t('game_runner_intro')} hint={t('game_runner_hint')} tombol={t('game_runner_mulai')} ikon="directions-run" onMulai={mulaiGame} />;
  }

  const w = st.lebar;
  const h = st.tinggi;
  const horizon = h * 0.23;
  const laneLeft = w * (-0.12 + st.jalur * 0.413);
  const laneTop = w * (0.4 + st.jalur * 0.067);
  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <HudGame sisa={sisa} total={30} poin={st.poin} combo={st.combo >= 3 ? st.combo : 0} nyawa={st.nyawa} />
      <Arena
        {...pan.panHandlers}
        onLayout={(e) => {
          st.lebar = e.nativeEvent.layout.width;
          st.tinggi = e.nativeEvent.layout.height;
          paksa();
        }}
      >
        {w > 0 && h > 0 ? (
          <>
            <Svg width={w} height={h} style={{ position: 'absolute' }}>
              <Defs>
                <LinearGradient id="langit" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#5CC8EE" />
                  <Stop offset="1" stopColor="#FFF3C9" />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={0} width={w} height={horizon + 4} fill="url(#langit)" />
              <Circle cx={w * 0.76} cy={horizon * 0.55} r={30} fill="#FFD35C" fillOpacity={0.3} />
              <Circle cx={w * 0.76} cy={horizon * 0.55} r={20} fill="#FFD35C" />
              {[0, 1, 2].map((i) => {
                const x = ((i * w) / 2 + st.frame * 0.5) % (w + 90) - 45;
                const y = horizon * (0.25 + i * 0.17);
                return <Path key={`a${i}`} d={`M${x - 28} ${y + 10} q-8 -14 8 -16 q6 -15 22 -9 q16 -6 20 8 q14 4 6 17 Z`} fill="#FFFFFF" />;
              })}
              <Path d={`M0 ${horizon + 6} L${w * 0.16} ${horizon - 34} L${w * 0.32} ${horizon - 4} L${w * 0.5} ${horizon - 40} L${w * 0.7} ${horizon - 2} L${w * 0.86} ${horizon - 28} L${w} ${horizon + 6} Z`} fill="#7CC9A4" />
              <Rect x={0} y={horizon} width={w} height={h - horizon} fill="#6DBB4C" />
              {Array.from({ length: 7 }).map((_, i) => {
                // Garis rumput mendekat supaya terasa berlari
                const u = ((i + (st.frame % 25) / 25) / 7) ** 2;
                const u2 = ((i + 0.5 + (st.frame % 25) / 25) / 7) ** 2;
                return <Rect key={`r${i}`} x={0} y={horizon + u * (h - horizon)} width={w} height={(u2 - u) * (h - horizon)} fill="#7FCB5B" />;
              })}
              <Polygon points={`${w * 0.385},${horizon} ${w * 0.615},${horizon} ${w * 1.2},${h} ${-w * 0.2},${h}`} fill="#FFFFFF" />
              <Polygon points={`${w * 0.4},${horizon} ${w * 0.6},${horizon} ${w * 1.12},${h} ${-w * 0.12},${h}`} fill="#4D5468" />
              <Polygon points={`${laneTop},${horizon} ${laneTop + w * 0.067},${horizon} ${laneLeft + w * 0.413},${h} ${laneLeft},${h}`} fill={W.kuning} fillOpacity={0.16} />
              {[1, 2].map((g) =>
                Array.from({ length: 6 }).map((_, i) => {
                  const u = ((i + (st.frame % 25) / 25) / 6) ** 2;
                  const u2 = Math.min(1, ((i + 0.5 + (st.frame % 25) / 25) / 6) ** 2);
                  const px = (v: number) => w * (0.4 + g * 0.067) + v * w * (-0.52 + g * 0.346);
                  const py = (v: number) => horizon + v * (h - horizon);
                  const s1 = 1 + u * 4;
                  const s2 = 1 + u2 * 4;
                  return <Polygon key={`d${g}-${i}`} points={`${px(u) - s1},${py(u)} ${px(u) + s1},${py(u)} ${px(u2) + s2},${py(u2)} ${px(u2) - s2},${py(u2)}`} fill="#FFFFFF" />;
                }),
              )}
            </Svg>
            {st.item.map((it, idx) => {
              const scale = 0.72 + Math.min(1, Math.max(0, it.y / Math.max(1, h))) * 0.42;
              const rint = rintangan(it.jenis);
              return (
                <View
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: posisiX(it.jalur, it.y) - 28,
                    top: it.y,
                    width: 56,
                    height: 56,
                    transform: [{ scale }],
                  }}
                >
                  <View
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: baik(it.jenis) ? (it.jenis === 'perisai' ? '#8BE6F5' : '#FFFFFF') : '#FF7B7F',
                      borderRadius: rint ? 14 : 28,
                      borderWidth: 3,
                      borderColor: TINTA,
                    }}
                  >
                    <T style={{ fontSize: 30 }}>{IKON[it.jenis]}</T>
                  </View>
                </View>
              );
            })}
            {st.tameng > 0 ? (
              <View pointerEvents="none" style={{ position: 'absolute', left: posisiX(st.jalur) - 52, bottom: st.melompat ? 46 : -2, width: 104, height: 140, borderRadius: 60, borderWidth: 2, borderColor: 'rgba(121,232,255,0.72)', backgroundColor: 'rgba(121,232,255,0.13)' }} />
            ) : null}
            <View pointerEvents="none" style={{ position: 'absolute', left: posisiX(st.jalur) - 34, bottom: 4, width: 68, height: 14, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.3)', transform: [{ scale: st.melompat ? 0.7 : 1 }] }} />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: posisiX(st.jalur) - 48,
                bottom: st.melompat ? 58 : 8 + Math.abs(Math.sin(st.frame * 0.45)) * 7,
                width: 96,
                alignItems: 'center',
                transform: [{ rotate: `${Math.sin(st.frame * 0.45) * 5}deg` }],
              }}
            >
              <ZimoKarakter tinggi={112} gambar={st.melompat ? 'zimo_kaget' : 'zimo_semangat'} />
            </View>
            {st.tameng > 0 ? (
              <View pointerEvents="none" style={{ position: 'absolute', right: 10, top: 10, height: 32, paddingHorizontal: 9, borderRadius: 16, borderWidth: 3, borderColor: TINTA, backgroundColor: '#8BE6F5', flexDirection: 'row', alignItems: 'center' }}>
                <MaterialIcons name="shield" size={17} color={TINTA} />
                <T style={{ ...judul(16, TINTA), marginLeft: 3 }}>{String(Math.ceil(st.tameng / 25))}</T>
              </View>
            ) : null}
            {st.frame < 90 ? (
              <View pointerEvents="none" style={{ position: 'absolute', left: 12, right: 12, top: h * 0.34, alignItems: 'center' }}>
                <View style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, borderWidth: 3, borderColor: TINTA, backgroundColor: '#FFFFFF' }}>
                  <T style={{ ...judul(15, TINTA), textAlign: 'center' }}>{`${t('game_runner_geser')}\n${t('game_runner_lompat')}`}</T>
                </View>
              </View>
            ) : null}
          </>
        ) : null}
      </Arena>
      <View style={{ height: 10 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {[
          { ikon: 'chevron-left' as const, aksi: () => pindahJalur(-1) },
          { ikon: 'keyboard-arrow-up' as const, aksi: lompat },
          { ikon: 'chevron-right' as const, aksi: () => pindahJalur(1) },
        ].map((b, i) => (
          <TombolArcade key={i} onTap={b.aksi} ikon={b.ikon} tinggi={48} warna={i === 1 ? W.kuning : '#FFFFFF'} sisi={i === 1 ? '#C99A00' : '#A9B4BC'} style={{ width: '31%' }} />
        ))}
      </View>
    </View>
  );
};
