import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

import { gambarZimo } from './assets';
import { t } from './i18n';
import { bunyiZimo } from './services/suara';
import { FONT, W } from './theme';
import type { PakaiBaju } from './types';
import { T } from './ui';

const HITAM = '#111111';
const GARIS = { stroke: HITAM, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

const m = (x: number): number => 191 - x;

const lenganKemeja = (kanan: boolean): string => {
  const x = (v: number) => (kanan ? m(v) : v);
  return `M ${x(42)} 160 L ${x(14)} 172 L ${x(5)} 198 L ${x(31)} 205 L ${x(40)} 184 Z`;
};

// Gambar baju/aksesori dengan kode, dipasang di atas gambar Zimo (ruang gambar 192 x 304)
const BajuSvg = ({ kode, klip }: { kode: string[]; klip?: boolean }) => (
  <Svg viewBox="0 0 192 304" width="100%" height="100%" style={{ overflow: klip ? 'hidden' : 'visible' }}>
    <G>
      {kode.map((k, idx) => (
        <G key={`${k}-${idx}`}>{gambarItem(k)}</G>
      ))}
    </G>
  </Svg>
);

const gambarItem = (kode: string): React.ReactNode => {
  switch (kode) {
    case 'kemeja': {
      const biru = '#5BB8E8';
      const kerah = (kanan: boolean) => {
        const x = (v: number) => (kanan ? m(v) : v);
        return `M ${x(66)} 155 L ${x(96)} 160 L ${x(88)} 184 Z`;
      };
      return (
        <>
          <Path d="M40 160 Q95 184 152 160 L156 254 Q95 266 35 254 Z" fill={biru} {...GARIS} strokeWidth={4} />
          <Path d={lenganKemeja(false)} fill={biru} {...GARIS} strokeWidth={4} />
          <Path d={lenganKemeja(true)} fill={biru} {...GARIS} strokeWidth={4} />
          <Path d="M91 172 L100 172 L103 204 L95.5 214 L88 204 Z" fill="#F29B3A" {...GARIS} strokeWidth={3} />
          <Path d={kerah(false)} fill="#FFFFFF" {...GARIS} strokeWidth={3} />
          <Path d={kerah(true)} fill="#FFFFFF" {...GARIS} strokeWidth={3} />
          <Circle cx={95.5} cy={226} r={2.8} fill={HITAM} />
          <Circle cx={95.5} cy={242} r={2.8} fill={HITAM} />
        </>
      );
    }
    case 'gaun': {
      const pink = '#F48FB1';
      return (
        <>
          <Circle cx={24} cy={182} r={15} fill={pink} {...GARIS} strokeWidth={4} />
          <Circle cx={m(24)} cy={182} r={15} fill={pink} {...GARIS} strokeWidth={4} />
          <Path
            d="M44 160 Q95 184 147 160 L142 208 L176 262 Q158 276 136 266 Q116 276 96 266 Q76 276 56 266 Q34 276 16 262 L50 208 Z"
            fill={pink}
            {...GARIS}
            strokeWidth={4}
          />
          {[
            [60, 238],
            [84, 250],
            [108, 240],
            [132, 250],
            [40, 254],
            [152, 238],
            [96, 226],
          ].map(([cx, cy], i) => (
            <Circle key={i} cx={cx} cy={cy} r={3.4} fill="#FFFFFF" />
          ))}
          <Rect x={48} y={202} width={95} height={12} rx={4} fill="#EC407A" {...GARIS} strokeWidth={3} />
        </>
      );
    }
    case 'celana':
      return (
        <>
          <Path d="M32 234 L160 234 L156 285 L100 287 L98 264 L93 264 L91 287 L36 285 Z" fill="#4F8FD6" {...GARIS} strokeWidth={4} />
          <Line x1={40} y1={277} x2={91} y2={278} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={2.5} strokeLinecap="round" />
          <Line x1={101} y1={278} x2={155} y2={277} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={2.5} strokeLinecap="round" />
          <Rect x={32} y={232} width={128} height={14} rx={3} fill="#2F66B0" {...GARIS} strokeWidth={3} />
          <Rect x={89} y={234} width={13} height={10} rx={2} fill="#F4C91C" />
        </>
      );
    case 'kacamata':
      return (
        <>
          <Line x1={52} y1={82} x2={34} y2={79} {...GARIS} strokeWidth={4.5} />
          <Line x1={138} y1={82} x2={157} y2={79} {...GARIS} strokeWidth={4.5} />
          <Line x1={92} y1={82} x2={98} y2={82} {...GARIS} strokeWidth={4.5} />
          <Rect x={52} y={74} width={40} height={29} rx={11} fill="#1F1F1F" {...GARIS} strokeWidth={4.5} />
          <Rect x={98} y={74} width={40} height={29} rx={11} fill="#1F1F1F" {...GARIS} strokeWidth={4.5} />
          <Line x1={61} y1={86} x2={69} y2={80} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
          <Line x1={107} y1={86} x2={115} y2={80} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
        </>
      );
    case 'topi': {
      const gelap = '#2B2B2B';
      return (
        <>
          <Ellipse cx={95.5} cy={13} rx={52.5} ry={10} fill={gelap} {...GARIS} strokeWidth={4} />
          <Rect x={68} y={-30} width={55} height={43} rx={8} fill={gelap} {...GARIS} strokeWidth={4} />
          <Rect x={68} y={-1} width={55} height={12} fill="#E04545" />
          <Rect x={68} y={-30} width={55} height={43} rx={8} fill="none" {...GARIS} strokeWidth={4} />
          <Line x1={77} y1={-22} x2={77} y2={-6} stroke="#FFFFFF" strokeOpacity={0.25} strokeWidth={3} strokeLinecap="round" />
        </>
      );
    }
    case 'tas':
      return (
        <>
          <Ellipse cx={17.5} cy={229.5} rx={12.5} ry={18.5} fill="none" stroke={HITAM} strokeWidth={7} />
          <Ellipse cx={17.5} cy={229.5} rx={12.5} ry={18.5} fill="none" stroke="#176F8A" strokeWidth={3} />
          <Rect x={-8} y={238} width={50} height={38} rx={9} fill="#1F90B3" {...GARIS} strokeWidth={4} />
          <Line x1={-6} y1={253} x2={40} y2={253} {...GARIS} strokeWidth={2.5} />
          <Circle cx={17} cy={253} r={3.4} fill="#F4C91C" />
        </>
      );
    case 'koper':
      return (
        <>
          <Rect x={164} y={228} width={20} height={16} rx={5} fill="none" stroke={HITAM} strokeWidth={6} />
          <Rect x={164} y={228} width={20} height={16} rx={5} fill="none" stroke="#6B4228" strokeWidth={2.5} />
          <Rect x={150} y={240} width={48} height={40} rx={6} fill="#94613F" {...GARIS} strokeWidth={4} />
          <Line x1={152} y1={256} x2={196} y2={256} {...GARIS} strokeWidth={2.5} />
          <Rect x={169} y={251} width={12} height={10} rx={2} fill="#F4C91C" />
        </>
      );
    case 'cincin':
      return (
        <>
          <Ellipse cx={173.5} cy={214.5} rx={8} ry={5.5} fill="none" stroke={HITAM} strokeWidth={6.5} />
          <Ellipse cx={173.5} cy={214.5} rx={8} ry={5.5} fill="none" stroke="#F4C91C" strokeWidth={3} />
          <Path d="M173.5 198 L180 205 L173.5 212 L167 205 Z" fill="#7DE3F4" {...GARIS} strokeWidth={2.5} />
        </>
      );
    case 'lipstik':
      return (
        <>
          <Path d="M80 102 Q95 126 110 102 Q95 111 80 102 Z" fill="#E8325A" {...GARIS} strokeWidth={3} />
          <Ellipse cx={99.5} cy={109.75} rx={3.5} ry={1.75} fill="#FFFFFF" fillOpacity={0.7} />
        </>
      );
    default:
      return null;
  }
};

const URUTAN = ['kaki', 'badan', 'tangan', 'tangan2', 'jari', 'kepala', 'wajah', 'mulut'];

const urutkanBaju = (baju: PakaiBaju[]): string[] =>
  [...baju]
    .sort((a, b) => URUTAN.indexOf(a.posisi) - URUTAN.indexOf(b.posisi))
    .map((b) => b.kode);

// Karakter Zimo + baju/aksesori yang sedang dipakai
export const ZimoKarakter = ({
  tinggi,
  gambar = 'zimo_normal',
  baju = [],
  klip,
  kedip,
}: {
  tinggi: number;
  gambar?: string;
  baju?: PakaiBaju[];
  klip?: boolean;
  kedip?: boolean;
}) => {
  const kode = useMemo(() => urutkanBaju(baju), [baju]);
  return (
    <View style={{ height: tinggi, aspectRatio: 192 / 304, overflow: klip ? 'hidden' : 'visible' }}>
      {/* Ukuran harus disebut: tanpa ini gambar tampil sebesar file aslinya, bukan sebesar tinggi yang diminta */}
      <Image source={gambarZimo(gambar)} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} resizeMode="contain" />
      {kedip ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View style={{ position: 'absolute', left: '34.5%', top: '26.7%', width: '8.6%', height: '4.2%', borderRadius: 99, backgroundColor: '#B1FEDA' }} />
          <View style={{ position: 'absolute', left: '56.9%', top: '26.7%', width: '8.6%', height: '4.2%', borderRadius: 99, backgroundColor: '#B1FEDA' }} />
          <View style={{ position: 'absolute', left: '35.6%', top: '28.4%', width: '6.4%', height: '1.2%', borderRadius: 99, backgroundColor: '#111111' }} />
          <View style={{ position: 'absolute', left: '58%', top: '28.4%', width: '6.4%', height: '1.2%', borderRadius: 99, backgroundColor: '#111111' }} />
        </View>
      ) : null}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <BajuSvg kode={kode} klip={klip} />
      </View>
    </View>
  );
};

// Pratinjau satu item di toko: Zimo memakai item itu, diperbesar ke bagian yang relevan
const FOKUS: Record<string, [number, number, number]> = {
  kemeja: [0.5, 0.62, 1.15],
  gaun: [0.5, 0.68, 1.15],
  celana: [0.5, 0.86, 1.6],
  kacamata: [0.5, 0.29, 2.4],
  topi: [0.5, 0.0, 2.2],
  tas: [0.1, 0.8, 2.4],
  koper: [0.9, 0.83, 2.4],
  cincin: [0.9, 0.7, 3.6],
  lipstik: [0.5, 0.36, 3.4],
};

export const PratinjauBaju = ({ kode, posisi }: { kode: string; posisi: string }) => {
  const [kotak, setKotak] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setKotak({ w: width, h: height });
  };
  const [fx, fy, zoom] = FOKUS[kode] ?? [0.5, 0.5, 1.0];
  const { w, h } = kotak;
  const tinggi = h * zoom;
  const lebar = tinggi * (192 / 304);
  return (
    <View style={{ flex: 1, overflow: 'hidden', borderRadius: 14 }} onLayout={onLayout} collapsable={false}>
      {w > 0 && h > 0 ? (
        <View
          style={{
            position: 'absolute',
            left: Math.round(w / 2 - fx * lebar),
            top: Math.round(h / 2 - fy * tinggi),
            width: lebar,
            height: tinggi,
            overflow: 'hidden',
          }}
        >
          <ZimoKarakter tinggi={tinggi} baju={[{ kode, posisi }]} klip />
        </View>
      ) : null}
    </View>
  );
};

// Efek 3D: gerak otomatis (napas, ayun, melayang), parallax, kedalaman, reaksi sentuh,
// dan bentuk tubuh menyesuaikan status gizi (kurus lebih ramping, lebih/obesitas lebih besar)
// Status gizi pengguna, diisi beranda. Zimo 2D (pembuka game) ikut kurus/gemuk tanpa perlu dioper satu-satu
export const statusZimo: { kini?: string } = {};

export const ZimoInteraktif = ({
  tinggi,
  gambar = 'zimo_normal',
  baju = [],
  status = statusZimo.kini,
  mode = 'ringan',
  naikBalon = 0,
}: {
  tinggi: number;
  gambar?: string;
  baju?: PakaiBaju[];
  status?: string;
  mode?: 'ringan' | 'panggung';
  naikBalon?: number; // geser balon sapaan ke atas supaya tidak menutupi kepala
}) => {
  const panggung = mode === 'panggung';
  const [gambarAktif, setGambarAktif] = useState(gambar);
  const [miring, setMiring] = useState(0);
  const [miringV, setMiringV] = useState(0);
  const [bereaksi, setBereaksi] = useState(false);
  const [sapaan, setSapaan] = useState<string | null>(null);
  const [kedip, setKedip] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const awalGeser = useRef(0);
  const posisiGeser = useRef(0);
  const skala = useRef(new Animated.Value(1)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const ayun = useRef(new Animated.Value(0)).current;
  const napas = useRef(new Animated.Value(0)).current;
  const lompat = useRef(new Animated.Value(0)).current;
  const lambai = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setGambarAktif(gambar);
  }, [gambar]);

  useEffect(() => {
    const loopAyun = Animated.loop(
      Animated.sequence([
        Animated.timing(ayun, { toValue: 1, duration: panggung ? 850 : 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(ayun, { toValue: -1, duration: panggung ? 850 : 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    const loopNapas = Animated.loop(
      Animated.sequence([
        Animated.timing(napas, { toValue: 1, duration: panggung ? 1250 : 1900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(napas, { toValue: 0, duration: panggung ? 1250 : 1900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    const loopLompat = panggung
      ? Animated.loop(
          Animated.sequence([
            Animated.delay(1400),
            Animated.timing(lompat, { toValue: 1, duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.timing(lompat, { toValue: 0, duration: 300, easing: Easing.in(Easing.quad), useNativeDriver: true }),
            Animated.delay(850),
          ]),
        )
      : null;
    loopAyun.start();
    loopNapas.start();
    loopLompat?.start();
    return () => {
      loopAyun.stop();
      loopNapas.stop();
      loopLompat?.stop();
      lompat.setValue(0);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [ayun, napas, lompat, panggung]);

  useEffect(() => {
    if (!panggung) {
      setSapaan(null);
      return;
    }
    let i = 0;
    let tutup: ReturnType<typeof setTimeout> | undefined;
    let lanjut: ReturnType<typeof setTimeout> | undefined;
    const muncul = () => {
      setSapaan(t(`zimo_sapa_${(i % 5) + 1}`));
      i++;
      if (tutup) clearTimeout(tutup);
      tutup = setTimeout(() => setSapaan(null), 3400);
      lanjut = setTimeout(muncul, 5800);
    };
    lanjut = setTimeout(muncul, 1100);
    return () => {
      if (tutup) clearTimeout(tutup);
      if (lanjut) clearTimeout(lanjut);
    };
  }, [panggung]);

  useEffect(() => {
    if (!panggung) {
      setKedip(false);
      return;
    }
    let aktif = true;
    let jeda: ReturnType<typeof setTimeout> | undefined;
    let tutup: ReturnType<typeof setTimeout> | undefined;
    const jadwal = () => {
      jeda = setTimeout(() => {
        if (!aktif) return;
        setKedip(true);
        tutup = setTimeout(() => {
          if (!aktif) return;
          setKedip(false);
          jadwal();
        }, 130);
      }, 2600 + Math.random() * 2200);
    };
    jadwal();
    return () => {
      aktif = false;
      if (jeda) clearTimeout(jeda);
      if (tutup) clearTimeout(tutup);
    };
  }, [panggung]);

  useEffect(() => {
    if (!panggung || sapaan == null || bereaksi) {
      lambai.stopAnimation();
      lambai.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(lambai, { toValue: 1, duration: 260, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(lambai, { toValue: -1, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(lambai, { toValue: 1, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(lambai, { toValue: 0, duration: 260, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [panggung, sapaan, bereaksi, lambai]);

  const sentuh = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    bunyiZimo();
    if (panggung) {
      setGambarAktif((g) => {
        const urut = ['zimo_kaget', 'zimo_lambai', 'zimo_semangat'];
        const idx = urut.indexOf(g);
        return urut[(idx + 1) % urut.length];
      });
    } else {
      setGambarAktif((g) => (g === 'zimo_kaget' ? 'zimo_semangat' : 'zimo_kaget'));
    }
    setBereaksi(true);
    setMiringV(-0.06);
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    skala.setValue(1);
    Animated.timing(skala, { toValue: 1.08, duration: 180, easing: Easing.out(Easing.back(1.7)), useNativeDriver: true }).start();
    timer.current = setTimeout(() => {
      setGambarAktif(gambar);
      setBereaksi(false);
      setMiring(0);
      setMiringV(0);
      Animated.timing(skala, { toValue: 1, duration: 180, easing: Easing.out(Easing.back(1.7)), useNativeDriver: true }).start();
    }, panggung ? 1500 : 1200);
  }, [gambar, skala, fade, panggung]);

  const sentuhRef = useRef(sentuh);
  sentuhRef.current = sentuh;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const x = evt.nativeEvent.locationX;
        awalGeser.current = x;
        posisiGeser.current = x;
        setMiring(Math.max(-0.2, Math.min(0.2, x / 180 - 0.5)));
        setMiringV(Math.max(-0.09, Math.min(0.09, evt.nativeEvent.locationY / 240 - 0.5)));
      },
      onPanResponderMove: (evt) => {
        const x = evt.nativeEvent.locationX;
        posisiGeser.current = x;
        setMiring(Math.max(-0.2, Math.min(0.2, x / 180 - 0.5)));
        setMiringV(Math.max(-0.09, Math.min(0.09, evt.nativeEvent.locationY / 240 - 0.5)));
      },
      onPanResponderRelease: () => {
        const geser = Math.abs(posisiGeser.current - awalGeser.current);
        if (geser > 24) {
          sentuhRef.current();
          return;
        }
        setMiring(0);
        setMiringV(0);
        if (geser < 8) sentuhRef.current();
      },
      onPanResponderTerminate: () => {
        setMiring(0);
        setMiringV(0);
      },
    }),
  ).current;

  const degY = `${(miring * 180) / Math.PI}deg`;
  const degX = `${(miringV * 180) / Math.PI}deg`;
  const bentuk =
    status === 'kurus'
      ? { sx: 0.8, sy: 1.03 }
      : status === 'berlebih'
        ? { sx: 1.1, sy: 1.02 }
        : status === 'obesitas'
          ? { sx: 1.24, sy: 1.04 }
          : { sx: 1, sy: 1 };

  const ayunDeg = panggung ? 15 : 9;
  const ayunRot = panggung ? 5 : 2;
  const lompatY = lompat.interpolate({ inputRange: [0, 1], outputRange: [0, -18] });

  return (
    <View style={{ height: tinggi }} {...pan.panHandlers}>
      {panggung ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 2,
              left: Math.max(2, tinggi * 0.03),
              opacity: ayun.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.35, 0.95, 0.35] }),
              transform: [{ translateY: ayun.interpolate({ inputRange: [-1, 1], outputRange: [4, -6] }) }, { rotate: ayun.interpolate({ inputRange: [-1, 1], outputRange: ['-10deg', '10deg'] }) }],
            }}
          >
            <MaterialIcons name="bubble-chart" size={Math.max(16, tinggi * 0.13)} color="rgba(255,255,255,0.8)" />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: tinggi * 0.42,
              right: 0,
              opacity: ayun.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.85, 0.3, 0.85] }),
              transform: [{ translateY: ayun.interpolate({ inputRange: [-1, 1], outputRange: [-7, 5] }) }],
            }}
          >
            <MaterialIcons name="auto-awesome" size={Math.max(14, tinggi * 0.11)} color={W.kuning} />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: tinggi * 0.18,
              right: Math.max(4, tinggi * 0.06),
              opacity: napas.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.85] }),
              transform: [{ scale: napas.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.15] }) }],
            }}
          >
            <MaterialIcons name="star" size={Math.max(12, tinggi * 0.09)} color="#FFFFFF" />
          </Animated.View>
        </>
      ) : null}
      {sapaan != null && !bereaksi ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -naikBalon,
            left: 0,
            maxWidth: '74%',
            backgroundColor: '#FFFFFF',
            borderRadius: 18,
            borderWidth: 2,
            borderColor: W.teks,
            paddingHorizontal: 10,
            paddingVertical: 6,
            zIndex: 4,
          }}
        >
          <T style={{ fontFamily: FONT.judul, fontSize: Math.max(11, Math.min(14, tinggi * 0.105)), lineHeight: 16, color: W.hijauTua }}>{sapaan}</T>
        </View>
      ) : null}
      {panggung && sapaan != null && !bereaksi ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: tinggi * 0.16,
            right: Math.max(0, tinggi * 0.02),
            zIndex: 5,
            transform: [
              { rotate: lambai.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-22deg', '0deg', '22deg'] }) },
              { scale: lambai.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.04, 0.96, 1.04] }) },
            ],
          }}
        >
          <MaterialIcons name="waving-hand" size={Math.max(22, tinggi * 0.17)} color={W.kuning} />
        </Animated.View>
      ) : null}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: tinggi * 0.08,
            width: tinggi * 0.72,
            height: tinggi * 0.72,
            borderRadius: tinggi * 0.36,
            backgroundColor: 'rgba(255,230,0,0.16)',
            opacity: napas.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.95] }),
            transform: [{ scale: napas.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.06] }) }],
          }}
        />
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: 4,
            width: tinggi * 0.46,
            height: 18,
            borderRadius: 100,
            backgroundColor: 'rgba(0,0,0,0.18)',
            shadowColor: W.kuning,
            shadowOpacity: 0.35,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 0 },
            elevation: 6,
            transform: [{ scaleX: napas.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] }) }],
          }}
        />
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: tinggi * 0.08,
            left: tinggi * 0.08,
            opacity: ayun.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.25, 0.8, 0.25] }),
            transform: [{ translateY: ayun.interpolate({ inputRange: [-1, 1], outputRange: [5, -5] }) }],
          }}
        >
          <T style={{ fontSize: Math.max(12, tinggi * 0.1) }}>✨</T>
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: tinggi * 0.3,
            right: tinggi * 0.06,
            opacity: ayun.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.8, 0.25, 0.8] }),
            transform: [{ translateY: ayun.interpolate({ inputRange: [-1, 1], outputRange: [-4, 5] }) }],
          }}
        >
          <T style={{ fontSize: Math.max(10, tinggi * 0.075) }}>⭐</T>
        </Animated.View>
        <Animated.View
          style={{
            transform: [{ translateY: napas.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) }],
          }}
        >
          <Animated.View style={{ transform: [{ translateY: lompatY }] }}>
            <Animated.View
              style={{
                transform: [
                  { perspective: 900 },
                  { rotate: ayun.interpolate({ inputRange: [-1, 1], outputRange: [`-${ayunRot}deg`, `${ayunRot}deg`] }) },
                  { rotateY: ayun.interpolate({ inputRange: [-1, 1], outputRange: [`-${ayunDeg}deg`, `${ayunDeg}deg`] }) },
                  { rotateX: ayun.interpolate({ inputRange: [-1, 1], outputRange: ['3deg', '-3deg'] }) },
                ],
              }}
            >
              <View style={{ transformOrigin: 'bottom', transform: [{ perspective: 830 }, { rotateY: degY }, { rotateX: degX }] }}>
                <Animated.View style={{ transform: [{ scale: skala }, { scaleX: bentuk.sx }, { scaleY: bentuk.sy }] }}>
                  <Animated.View style={{ opacity: fade }}>
                    <View style={{ height: tinggi, alignItems: 'center', justifyContent: 'flex-end' }}>
                      {[4, 3, 2, 1].map((i) => (
                        <View
                          key={i}
                          pointerEvents="none"
                          style={{
                            position: 'absolute',
                            bottom: 0,
                            transform: [{ translateX: i * 2.5 }],
                            opacity: 0.08,
                          }}
                        >
                          <Image
                            source={gambarZimo(gambarAktif)}
                            style={{ height: tinggi, aspectRatio: 192 / 304, tintColor: '#173963' }}
                            resizeMode="contain"
                          />
                        </View>
                      ))}
                      <ZimoKarakter tinggi={tinggi} gambar={gambarAktif} baju={baju} kedip={panggung && kedip && !bereaksi} />
                    </View>
                  </Animated.View>
                </Animated.View>
              </View>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </View>
      {bereaksi ? (
        <View
          style={{
            position: 'absolute',
            top: 2,
            right: 0,
            backgroundColor: '#FFFFFF',
            borderRadius: 18,
            borderWidth: 2,
            borderColor: W.teks,
            paddingHorizontal: 12,
            paddingVertical: 7,
          }}
        >
          <T style={{ fontFamily: FONT.judul, fontSize: 15, lineHeight: 17, color: W.merahTua }}>{t('zimo_reaksi')}</T>
        </View>
      ) : null}
    </View>
  );
};
