import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Easing, PanResponder, PixelRatio, Platform, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as THREE from 'three';

import { t } from '../i18n';
import { bunyiZimo } from '../services/suara';
import { FONT, W } from '../theme';
import type { PakaiBaju } from '../types';
import { T } from '../ui';
import { ZimoInteraktif } from '../zimo';
import { buatZimo, type ModelZimo, type Reaksi } from './model';

// Kanvas lebih besar dari tubuh Zimo supaya topi, lambaian, dan lompatan tidak terpotong
const TINGGI_TUBUH = 3.06;
const RUANG = 1.3;
const BAWAH = 0.16;
const FOV = 26;
const REAKSI: Reaksi[] = ['kaget', 'lambai', 'semangat'];

type Props = {
  tinggi: number;
  baju?: PakaiBaju[];
  status?: string;
  // false = berhenti menggambar (halaman tidak terlihat / tertutup panel) supaya hemat baterai
  aktif?: boolean;
  // Isi balon ditentukan dari luar (null = tanpa balon), sapaan otomatis dimatikan
  balon?: string | null;
  // Diisi model saat siap, untuk menggerakkan Zimo dari luar
  kendali?: React.MutableRefObject<KendaliZimo | null>;
};

export type KendaliZimo = Pick<ModelZimo, 'mangap' | 'makan' | 'reaksi' | 'sapa'>;

// Zimo 3D di beranda: geser untuk memutar, ketuk untuk reaksi.
// Kalau perangkat tidak mendukung WebGL, kembali ke Zimo 2D.
export const Zimo3D = (props: Props) => {
  const [gagal, setGagal] = useState(false);
  if (gagal) return <ZimoInteraktif tinggi={props.tinggi} baju={props.baju} status={props.status} mode="panggung" />;
  return (
    <BatasGagal onGagal={() => setGagal(true)}>
      <Panggung3D {...props} onGagal={() => setGagal(true)} />
    </BatasGagal>
  );
};

class BatasGagal extends React.Component<{ onGagal: () => void; children: React.ReactNode }, { rusak: boolean }> {
  state = { rusak: false };
  static getDerivedStateFromError() {
    return { rusak: true };
  }
  componentDidCatch() {
    this.props.onGagal();
  }
  render() {
    return this.state.rusak ? null : this.props.children;
  }
}

const Panggung3D = ({ tinggi, baju = [], status, aktif = true, balon, kendali, onGagal }: Props & { onGagal: () => void }) => {
  const model = useRef<ModelZimo | null>(null);
  const bersihkan = useRef<(() => void) | null>(null);
  const mulaiUlang = useRef<(() => void) | null>(null);
  const jalan = useRef(aktif);
  const [bereaksi, setBereaksi] = useState(false);
  const [sapaan, setSapaan] = useState<string | null>(null);
  const urutan = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const muncul = useRef(new Animated.Value(0)).current;
  const denyut = useRef(new Animated.Value(0)).current;

  const sisi = Math.round(tinggi * RUANG);
  const kode = useMemo(() => baju.map((b) => b.kode), [baju]);
  const terbaru = useRef({ kode, status });
  terbaru.current = { kode, status };

  useEffect(() => {
    model.current?.aturBaju(kode);
    model.current?.aturStatus(status);
    mulaiUlang.current?.();
  }, [kode, status]);

  useEffect(() => {
    const atur = () => {
      jalan.current = aktif && AppState.currentState !== 'background';
      if (jalan.current) mulaiUlang.current?.();
    };
    atur();
    const sub = AppState.addEventListener('change', atur);
    return () => sub.remove();
  }, [aktif]);

  useEffect(
    () => () => {
      bersihkan.current?.();
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const siapkan = (gl: ExpoWebGLRenderingContext) => {
    try {
      const lebarGl = gl.drawingBufferWidth;
      const tinggiGl = gl.drawingBufferHeight;
      const kanvas: any =
        Platform.OS === 'web'
          ? (gl as any).canvas
          : { width: lebarGl, height: tinggiGl, clientWidth: lebarGl, clientHeight: tinggiGl, style: {}, addEventListener: () => {}, removeEventListener: () => {} };
      const renderer = new THREE.WebGLRenderer({ canvas: kanvas, context: gl as any, alpha: true, antialias: true });
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight('#FFFFFF', '#C4F2DD', 2.35));
      const utama = new THREE.DirectionalLight('#FFF6E0', 1.7);
      utama.position.set(-2.4, 4.6, 4.2);
      scene.add(utama);
      const tepi = new THREE.DirectionalLight('#CFF6FF', 1.1);
      tepi.position.set(3, 2.5, -2.5);
      scene.add(tepi);

      const terlihat = TINGGI_TUBUH * RUANG;
      const kamera = new THREE.PerspectiveCamera(FOV, lebarGl / Math.max(1, tinggiGl), 0.1, 50);
      const tengah = terlihat / 2 - BAWAH;
      kamera.position.set(0, tengah + 0.25, terlihat / 2 / Math.tan(((FOV / 2) * Math.PI) / 180));
      kamera.lookAt(0, tengah, 0);

      const zimo = buatZimo();
      scene.add(zimo.akar);
      zimo.aturBaju(terbaru.current.kode);
      zimo.aturStatus(terbaru.current.status);
      model.current = zimo;
      if (kendali) kendali.current = zimo;

      let bingkai: number | null = null;
      let lalu = 0;
      let hidup = true;
      const gambar = (kini: number) => {
        bingkai = null;
        if (!hidup) return;
        const dt = lalu === 0 ? 0.016 : Math.min(0.05, (kini - lalu) / 1000);
        lalu = kini;
        if (Platform.OS === 'web') {
          const px = Math.min(2, PixelRatio.get());
          const w = Math.round(kanvas.clientWidth * px);
          const h = Math.round(kanvas.clientHeight * px);
          if (w > 0 && h > 0 && (kanvas.width !== w || kanvas.height !== h)) renderer.setSize(w, h, false);
        }
        zimo.perbarui(dt);
        renderer.render(scene, kamera);
        gl.endFrameEXP();
        if (jalan.current) bingkai = requestAnimationFrame(gambar);
        else lalu = 0;
      };
      mulaiUlang.current = () => {
        if (hidup && bingkai == null) bingkai = requestAnimationFrame(gambar);
      };
      bersihkan.current = () => {
        hidup = false;
        if (bingkai != null) cancelAnimationFrame(bingkai);
        mulaiUlang.current = null;
        model.current = null;
        if (kendali) kendali.current = null;
        zimo.buang();
        renderer.dispose();
      };
      mulaiUlang.current();
      Animated.timing(muncul, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    } catch (e) {
      console.warn('Zimo 3D gagal dimuat, memakai versi 2D', e);
      onGagal();
    }
  };

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(denyut, { toValue: 1, duration: 1250, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(denyut, { toValue: 0, duration: 1250, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [denyut]);

  // Balon sapaan bergantian, sambil melambai
  const sapaSendiri = balon === undefined;
  useEffect(() => {
    if (!aktif || !sapaSendiri) return;
    let i = 0;
    let tutup: ReturnType<typeof setTimeout> | undefined;
    let lanjut: ReturnType<typeof setTimeout> | undefined;
    const tampil = () => {
      setSapaan(t(`zimo_sapa_${(i % 5) + 1}`));
      model.current?.sapa(true);
      i++;
      tutup = setTimeout(() => {
        setSapaan(null);
        model.current?.sapa(false);
      }, 3400);
      lanjut = setTimeout(tampil, 5800);
    };
    lanjut = setTimeout(tampil, 1100);
    return () => {
      if (tutup) clearTimeout(tutup);
      if (lanjut) clearTimeout(lanjut);
      setSapaan(null);
      model.current?.sapa(false);
    };
  }, [aktif, sapaSendiri]);

  const sentuh = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    bunyiZimo();
    model.current?.reaksi(REAKSI[urutan.current++ % REAKSI.length]);
    setBereaksi(true);
    timer.current = setTimeout(() => setBereaksi(false), 1500);
  }, []);

  const xLalu = useRef(0);
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Geseran di atas Zimo memutar Zimo, bukan memindahkan halaman
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        xLalu.current = 0;
      },
      onPanResponderMove: (_, g) => {
        if (Math.abs(g.dx) < 4 && xLalu.current === 0) return;
        model.current?.putar((g.dx - xLalu.current) * 0.014);
        xLalu.current = g.dx;
      },
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8) sentuh();
        else model.current?.lepas(g.vx * 14);
      },
      onPanResponderTerminate: () => model.current?.lepas(0),
    }),
  ).current;

  const lebar = tinggi * 0.82;
  const hias = (gaya: any, ikon: 'bubble-chart' | 'auto-awesome' | 'star', ukuran: number, warna: string, balik = false) => (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        ...gaya,
        opacity: denyut.interpolate({ inputRange: [0, 1], outputRange: balik ? [0.85, 0.3] : [0.3, 0.9] }),
        transform: [{ translateY: denyut.interpolate({ inputRange: [0, 1], outputRange: balik ? [-6, 5] : [4, -6] }) }],
      }}
    >
      <MaterialIcons name={ikon} size={ukuran} color={warna} />
    </Animated.View>
  );

  return (
    <View
      accessible
      accessibilityLabel="Zimo"
      style={[{ width: lebar, height: tinggi }, Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'grab' } as any) : null]}
      {...pan.panHandlers}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: (lebar - tinggi * 0.78) / 2,
          bottom: tinggi * 0.08,
          width: tinggi * 0.78,
          height: tinggi * 0.78,
          borderRadius: tinggi * 0.39,
          backgroundColor: 'rgba(255,230,0,0.16)',
          opacity: denyut.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.95] }),
          transform: [{ scale: denyut.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.06] }) }],
        }}
      />
      {hias({ top: tinggi * 0.04, left: 0 }, 'bubble-chart', Math.max(16, tinggi * 0.12), 'rgba(255,255,255,0.8)')}
      {hias({ top: tinggi * 0.5, right: -4 }, 'auto-awesome', Math.max(14, tinggi * 0.1), W.kuning, true)}
      {hias({ top: tinggi * 0.1, right: 2 }, 'star', Math.max(12, tinggi * 0.08), '#FFFFFF')}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: sisi,
          height: sisi,
          left: (lebar - sisi) / 2,
          bottom: -(tinggi * BAWAH) / TINGGI_TUBUH,
          opacity: muncul,
        }}
      >
        <GLView style={{ width: sisi, height: sisi }} msaaSamples={4} onContextCreate={siapkan as any} />
      </Animated.View>
      {(sapaSendiri ? bereaksi || sapaan != null : balon != null) ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -tinggi * 0.13,
            ...(bereaksi && sapaSendiri ? { right: -8 } : { left: -8, maxWidth: '78%' }),
            backgroundColor: '#FFFFFF',
            borderRadius: 18,
            borderWidth: 2,
            borderColor: W.teks,
            paddingHorizontal: 11,
            paddingVertical: 6,
          }}
        >
          <T style={{ fontFamily: FONT.judul, fontSize: 14, lineHeight: 17, color: bereaksi && sapaSendiri ? W.merahTua : W.hijauTua }}>
            {!sapaSendiri ? balon : bereaksi ? t('zimo_reaksi') : sapaan}
          </T>
        </View>
      ) : null}
    </View>
  );
};
