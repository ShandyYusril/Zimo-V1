import React, { useEffect, useRef, useState } from 'react';
import { PanResponder, ScrollView, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Svg, { Circle, Defs, LinearGradient, Line, Polygon, Rect, Stop } from 'react-native-svg';

import { t } from '../i18n';
import { bunyiZimo } from '../services/suara';
import { W, judul } from '../theme';
import { BouncyTap, T, Tombol } from '../ui';
import { HasilGame } from '../widgets';
import { ZimoInteraktif } from '../zimo';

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

  const badge = (ikon: string, teks: string, warna: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)' }}>
      <T style={{ fontSize: 15 }}>{ikon}</T>
      <View style={{ width: 4 }} />
      <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{teks}</T>
    </View>
  );

  if (!mulai) {
    const bubble = (ikon: string, bg: string, pos: any) => (
      <View style={[{ position: 'absolute', width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, borderWidth: 3, borderColor: '#FFFFFF', ...pos }]}>
        <T style={{ fontSize: 30 }}>{ikon}</T>
      </View>
    );
    return (
      <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
        <ScrollView>
          <View style={{ alignItems: 'center' }}>
            <View style={{ height: 5 }} />
            <View style={{ width: 170, height: 170, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ ...{ position: 'absolute', width: 170, height: 170, borderRadius: 85, backgroundColor: '#173963', shadowColor: W.kuning, shadowOpacity: 0.24, shadowRadius: 28 } }} />
              {bubble('🍎', W.limau, { left: 20, top: 22 })}
              {bubble('💧', '#B8F1FF', { right: 18, top: 53 })}
              <ZimoInteraktif tinggi={138} />
            </View>
            <View style={{ height: 3 }} />
            <T style={judul(26, W.kuning)}>{t('game_runner_intro')}</T>
            <View style={{ height: 8 }} />
            <T style={{ color: '#FFFFFF', fontSize: 12.5, lineHeight: 18.1, fontWeight: '600', textAlign: 'center' }}>{t('game_runner_hint')}</T>
          </View>
        </ScrollView>
        <Tombol onTap={mulaiGame} warna={W.kuning} warnaTeks={W.hijauTua} ikon="directions-run" style={{ alignSelf: 'stretch' }}>
          {t('game_runner_mulai')}
        </Tombol>
      </View>
    );
  }

  const w = st.lebar;
  const h = st.tinggi;
  const horizon = h * 0.23;
  const laneLeft = w * (-0.12 + st.jalur * 0.413);
  const laneTop = w * (0.4 + st.jalur * 0.067);
  const offset = (st.frame * 9) % 72;
  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 3 }}>
        {badge('⏱️', String(sisa), W.kuning)}
        <View style={{ width: 8 }} />
        {badge('⭐', String(st.poin), W.limau)}
        {st.combo >= 3 ? (
          <>
            <View style={{ width: 8 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20, backgroundColor: W.kuning }}>
              <MaterialIcons name="local-fire-department" size={14} color={W.merahTua} />
              <View style={{ width: 3 }} />
              <T style={{ color: W.merahTua, fontWeight: '900', fontSize: 12 }}>{`x${st.combo}`}</T>
            </View>
          </>
        ) : null}
        {st.tameng > 0 ? (
          <>
            <View style={{ width: 8 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 20, backgroundColor: '#9FE8FF' }}>
              <MaterialIcons name="shield" size={14} color="#173963" />
              <View style={{ width: 3 }} />
              <T style={{ color: '#173963', fontWeight: '900', fontSize: 12 }}>{String(Math.ceil(st.tameng / 25))}</T>
            </View>
          </>
        ) : null}
        <View style={{ flex: 1 }} />
        {[0, 1, 2].map((i) => (
          <T key={i} style={{ fontSize: 20, color: i < st.nyawa ? W.merah : 'rgba(255,255,255,0.24)', marginLeft: 3 }}>♥</T>
        ))}
      </View>
      <View style={{ height: 7 }} />
      <T style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '600', textAlign: 'center' }}>{`${t('game_runner_geser')}  •  ${t('game_runner_lompat')}`}</T>
      <View style={{ height: 7 }} />
      <View
        style={{ flex: 1, borderRadius: 26, overflow: 'hidden' }}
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
                  <Stop offset="0" stopColor="#8AD7EA" />
                  <Stop offset="1" stopColor="#28617C" />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={0} width={w} height={h} fill="url(#langit)" />
              {Array.from({ length: 10 }).map((_, i) => {
                const tg = 22 + (i % 4) * 13;
                return <Rect key={`b${i}`} x={(i * w) / 10} y={horizon - tg} width={w / 13} height={tg} fill="#3E7183" opacity={0.72} />;
              })}
              <Polygon points={`${w * 0.4},${horizon} ${w * 0.6},${horizon} ${w * 1.12},${h} ${-w * 0.12},${h}`} fill="#27344E" />
              <Polygon
                points={`${laneTop},${horizon} ${laneTop + w * 0.067},${horizon} ${laneLeft + w * 0.413},${h} ${laneLeft},${h}`}
                fill={W.kuning}
                fillOpacity={0.13}
              />
              {[1, 2].map((i) => (
                <Line key={`g${i}`} x1={w * (0.4 + i * 0.067)} y1={horizon} x2={w * (-0.12 + i * 0.413)} y2={h} stroke="#FFFFFF" strokeOpacity={0.58} strokeWidth={2} />
              ))}
              {Array.from({ length: 12 }).map((_, i) => {
                const y = horizon + ((i * 72 + offset) % Math.max(1, h - horizon));
                const progress = Math.min(1, Math.max(0, (y - horizon) / Math.max(1, h - horizon)));
                const panjang = 10 + progress * 34;
                return (
                  <Line key={`d${i}`} x1={w / 2 - panjang} y1={y} x2={w / 2 + panjang} y2={y} stroke="#FFFFFF" strokeOpacity={0.18 + progress * 0.25} strokeWidth={2 + progress * 2} />
                );
              })}
              {Array.from({ length: 16 }).map((_, i) => {
                const x = (i * 53 + 18) % Math.max(1, w);
                const y = (i * 71 + st.frame * 3) % Math.max(1, horizon);
                return <Circle key={`s${i}`} cx={x} cy={y} r={i % 2 === 0 ? 1.8 : 1.1} fill="#FFFFFF" fillOpacity={0.45} />;
              })}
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
                      backgroundColor: baik(it.jenis) ? (it.jenis === 'perisai' ? '#B8F1FF' : '#FFFFFF') : '#FFB3B3',
                      borderRadius: rint ? 14 : 28,
                      borderWidth: 3,
                      borderColor: rint ? W.merahTua : '#FFFFFF',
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
            <View style={{ position: 'absolute', left: posisiX(st.jalur) - 48, bottom: st.melompat ? 50 : 2, width: 96, height: 126, alignItems: 'center', justifyContent: 'flex-end' }}>
              <ZimoInteraktif tinggi={100} />
            </View>
          </>
        ) : null}
      </View>
      <View style={{ height: 10 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {[
          { ikon: 'chevron-left' as const, aksi: () => pindahJalur(-1) },
          { ikon: 'keyboard-arrow-up' as const, aksi: lompat },
          { ikon: 'chevron-right' as const, aksi: () => pindahJalur(1) },
        ].map((b, i) => (
          <BouncyTap key={i} onTap={b.aksi} style={{ width: '31%' }}>
            <View style={{ height: 50, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
              <MaterialIcons name={b.ikon} size={28} color={i === 1 ? W.kuning : '#FFFFFF'} />
            </View>
          </BouncyTap>
        ))}
      </View>
    </View>
  );
};
