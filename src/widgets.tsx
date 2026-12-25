import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  LayoutChangeEvent,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';

import { GAMBAR } from './assets';
import { useApp } from './context';
import { t } from './i18n';
import { FONT, W, statusColor } from './theme';
import { bacaCache, segarkan, ubahCache, umurCache } from './services/cache';
import type { BerandaModel, PakaiBaju, SurveiModel } from './types';
import { BouncyTap, IkonNama, T, Tombol } from './ui';

// Memuat data async generik (loading, error + coba lagi). Data lama tetap tampil selama memuat ulang.
// builder menerima muatUlang untuk dipanggil setelah data berubah, dan ubah untuk langsung mengganti
// tampilan sebelum server menjawab. Dipakai di dalam panel/halaman.
// kunci: simpan hasilnya supaya pembukaan berikutnya langsung tampil (diperbarui di belakang layar).
// segar: selama umurnya masih di bawah ini (ms), server tidak ditanya lagi.
export function MuatData<T>({
  ambil,
  builder,
  warnaLoading = W.hijauTua,
  kunci,
  basi,
  segar = 0,
}: {
  ambil: () => Promise<T>;
  builder: (data: T, muatUlang: () => Promise<void>, ubah: (fn: (data: T) => T) => void) => React.ReactNode;
  warnaLoading?: string;
  kunci?: string;
  basi?: (data: T) => T | null;
  segar?: number;
}) {
  const { showSnack } = useApp();
  const [awal] = useState(() => (kunci != null ? bacaCache<T>(kunci, basi) : null));
  const [data, setData] = useState<T | null>(awal?.data ?? null);
  const [ada, setAda] = useState(awal != null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [coba, setCoba] = useState(0);
  const ambilRef = useRef(ambil);
  ambilRef.current = ambil;
  const dataRef = useRef<T | null>(data);
  const adaRef = useRef(ada);
  // Hanya jawaban terbaru yang dipakai, jawaban lama yang datang belakangan diabaikan
  const nomor = useRef(0);

  const minta = useCallback(
    async (paksa: boolean): Promise<string | null> => {
      const n = ++nomor.current;
      try {
        const d = await (kunci != null ? segarkan(kunci, ambilRef.current, paksa) : ambilRef.current());
        if (n !== nomor.current) return null;
        dataRef.current = d;
        adaRef.current = true;
        setData(() => d);
        setAda(true);
        setError(null);
        return null;
      } catch (e: any) {
        return n === nomor.current ? String(e?.message ?? e).replace(/^Error: /, '') : null;
      }
    },
    [kunci],
  );

  useEffect(() => {
    if (adaRef.current && kunci != null && umurCache(kunci) < segar) return;
    setLoading(true);
    minta(false).then((pesan) => {
      if (pesan != null) {
        if (adaRef.current) showSnack(pesan);
        else setError(pesan);
      }
      setLoading(false);
    });
    return () => {
      nomor.current++;
    };
  }, [coba]);

  const muatUlang = useCallback(async () => {
    const pesan = await minta(true);
    if (pesan != null) showSnack(pesan);
  }, [minta, showSnack]);

  const ubah = useCallback(
    (fn: (d: T) => T) => {
      if (!adaRef.current) return;
      nomor.current++;
      const d = fn(dataRef.current as T);
      dataRef.current = d;
      setData(() => d);
      if (kunci != null) ubahCache(kunci, d);
    },
    [kunci],
  );

  if (ada) return <>{builder(data as T, muatUlang, ubah)}</>;
  if (loading || !error) return <SpinnerTengah warna={warnaLoading} />;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <MaterialIcons name="cloud-off" size={64} color={W.hijau} />
      <T style={{ fontWeight: '600', textAlign: 'center', marginTop: 12, color: W.teks }}>{error}</T>
      <View style={{ height: 16 }} />
      <Tombol
        onTap={() => {
          setError(null);
          setLoading(true);
          setCoba((c) => c + 1);
        }}
      >
        {t('coba_lagi')}
      </Tombol>
    </View>
  );
}

export const SpinnerTengah = ({ warna = W.hijau }: { warna?: string }) => (
  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
    <ActivityIndicator size="large" color={warna} />
  </View>
);

// Teks judul bergaya game: isi putih dengan garis tepi tebal (seperti "Haloo Zimo")
export const TeksTimbul = ({
  teks,
  ukuran = 40,
  isi = '#FFFFFF',
  garis = W.teks,
}: {
  teks: string;
  ukuran?: number;
  isi?: string;
  garis?: string;
}) => {
  const gayaDasar = {
    fontFamily: FONT.judul,
    fontSize: ukuran,
    lineHeight: ukuran * 1.15,
    textAlign: 'center' as const,
  };
  const r = ukuran * 0.1;
  const arah = useMemo(() => {
    const arr: { x: number; y: number }[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      arr.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    return arr;
  }, [r]);
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      {arah.map((a, i) => (
        <Text key={i} style={[gayaDasar, { position: 'absolute', color: garis, transform: [{ translateX: a.x }, { translateY: a.y }] }]}>
          {teks}
        </Text>
      ))}
      <Text style={[gayaDasar, { color: isi }]}>{teks}</Text>
    </View>
  );
};

// Satu pilihan jawaban berbentuk pil: hijau muda saat dipilih, abu saat tidak
export const PilihanTombol = ({
  teks,
  dipilih,
  onTap,
  depan,
}: {
  teks: string;
  dipilih: boolean;
  onTap: () => void;
  depan?: React.ReactNode;
}) => {
  const anim = useRef(new Animated.Value(dipilih ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: dipilih ? 1 : 0, duration: 200, useNativeDriver: false }).start();
  }, [dipilih, anim]);
  const backgroundColor = anim.interpolate({ inputRange: [0, 1], outputRange: [W.abu, W.limau] });
  const borderColor = anim.interpolate({ inputRange: [0, 1], outputRange: ['rgba(139,174,54,0)', W.hijau] });
  return (
    <BouncyTap onTap={onTap}>
      <Animated.View
        style={{
          height: 46,
          paddingHorizontal: 20,
          borderRadius: 23,
          borderWidth: 2,
          borderColor,
          backgroundColor,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {depan ? <View style={{ marginRight: 12 }}>{depan}</View> : null}
        <T style={{ fontSize: 17, fontWeight: '700', color: W.teks }} numberOfLines={1}>
          {teks}
        </T>
      </Animated.View>
    </BouncyTap>
  );
};

// Baris atas layar survei: panah kembali + bar progres dengan kepala Zimo di ujungnya
export const BarSurvei = ({ progres, onKembali }: { progres: number; onKembali?: () => void }) => {
  const { width: lebarLayar } = useWindowDimensions();
  const [lebar, setLebar] = useState(Math.max(0, lebarLayar - 66 - 74));
  const anim = useRef(new Animated.Value(progres)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: progres, duration: 350, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [progres, anim]);
  const kepala = 40;
  const lebarIsi = Math.max(0, lebar - kepala);
  const lebarAnim = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [kepala / 2, kepala / 2 + lebarIsi],
  });
  const leftAnim = anim.interpolate({ inputRange: [0, 1], outputRange: [0, lebarIsi] });
  const onLayout = (e: LayoutChangeEvent) => setLebar(e.nativeEvent.layout.width);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Pressable onPress={onKembali} hitSlop={8} style={{ width: 66, alignItems: 'center', justifyContent: 'center' }}>
        <MaterialIcons name="chevron-left" size={34} color={W.hijauTua} />
      </Pressable>
      <View style={{ flex: 1 }} onLayout={onLayout}>
        <View style={{ height: kepala, justifyContent: 'center' }}>
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              height: 16,
              backgroundColor: '#FFFFFF',
              borderRadius: 8,
              borderWidth: 2,
              borderColor: W.hijau,
            }}
          />
          <Animated.View style={{ position: 'absolute', left: 0, height: 16, width: lebarAnim, backgroundColor: W.hijau, borderRadius: 8 }} />
          <Animated.View
            style={{
              position: 'absolute',
              left: leftAnim,
              width: kepala,
              height: kepala,
              borderRadius: 20,
              backgroundColor: 'rgba(255,230,0,0.7)',
              borderWidth: 2,
              borderColor: W.hijau,
              overflow: 'hidden',
            }}
          >
            <Image source={GAMBAR.zimo_normal} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          </Animated.View>
        </View>
      </View>
      <View style={{ width: 20 }} />
    </View>
  );
};

// Pemilih angka putar (usia, tinggi, berat): angka tengah besar hijau, tetangganya makin pudar
export const RodaAngka = ({
  min,
  max,
  awal,
  onChanged,
}: {
  min: number;
  max: number;
  awal: number;
  onChanged: (nilai: number) => void;
}) => {
  const data = useMemo(() => {
    const arr: number[] = [];
    for (let v = min; v <= max; v++) arr.push(v);
    return arr;
  }, [min, max]);
  const [terpilih, setTerpilih] = useState(awal - min);
  const onChangedRef = useRef(onChanged);
  onChangedRef.current = onChanged;
  const flatRef = useRef<any>(null);
  const initial = Math.min(Math.max(0, awal - min), data.length - 1);

  // Update terpilih dari offset scroll (snap tiap 66 px)
  const tanganiScroll = (e: any) => {
    const offset = e.nativeEvent.contentOffset.y;
    const idx = Math.min(Math.max(0, Math.round(offset / 66)), data.length - 1);
    if (idx !== terpilih) {
      setTerpilih(idx);
      onChangedRef.current(min + idx);
    }
  };

  const siap = useRef(false);

  return (
    <View style={{ height: 330, width: 220 }}>
      <Animated.FlatList
        ref={flatRef}
        data={data}
        keyExtractor={(item) => String(item)}
        showsVerticalScrollIndicator={false}
        snapToInterval={66}
        decelerationRate="fast"
        contentContainerStyle={{ paddingVertical: 132 }}
        onLayout={() => {
          if (siap.current) return;
          siap.current = true;
          flatRef.current?.scrollToOffset({ offset: initial * 66, animated: false });
        }}
        onScroll={tanganiScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={tanganiScroll}
        onScrollEndDrag={tanganiScroll}
        renderItem={({ item, index }) => {
          const jarak = Math.abs(index - terpilih);
          const ukuran = jarak === 0 ? 62 : jarak === 1 ? 44 : 34;
          const warna = jarak === 0 ? W.hijau : jarak === 1 ? '#B0AFA6' : '#E6E4DA';
          return (
            <View style={{ height: 66, alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ fontFamily: FONT.judul, fontSize: ukuran, lineHeight: ukuran * 1.15, color: warna }}>{item}</T>
            </View>
          );
        }}
      />
    </View>
  );
};

// Skala IMT 15-40 berwarna (kurang -> normal -> obesitas) dengan penanda posisi "Kamu: 17"
export const SkalaImt = ({ imt }: { imt: number }) => {
  const [lebar, setLebar] = useState(0);
  const batas = [15, 18, 25, 30, 40];
  const pos = Math.min(1, Math.max(0, (imt - 15) / 25));
  const statusImt = imt < 18.5 ? 'kurus' : imt < 25 ? 'normal' : imt < 30 ? 'berlebih' : 'obesitas';
  const leftPenanda = Math.min(Math.max(0, lebar * pos - 32), Math.max(0, lebar - 64));
  const leftTitik = Math.min(Math.max(0, lebar * pos - 7), Math.max(0, lebar - 14));
  return (
    <View onLayout={(e) => setLebar(e.nativeEvent.layout.width)} style={{ width: '100%' }}>
      <View style={{ height: 30 }}>
        {lebar > 0 ? (
          <View
            style={{
              position: 'absolute',
              left: leftPenanda,
              width: 64,
              paddingVertical: 3,
              backgroundColor: '#000000',
              borderRadius: 8,
            }}
          >
            <T style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700', textAlign: 'center' }}>
              {`${t('kamu')}: ${Math.round(imt)}`}
            </T>
          </View>
        ) : null}
      </View>
      <View style={{ height: 16, justifyContent: 'center' }}>
        <LinearGradient
          colors={[W.biru, W.hijau, W.kuning, W.merahTua]}
          locations={[0, 0.3, 0.65, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{ height: 5, borderRadius: 3 }}
        />
        {lebar > 0 ? (
          <View
            style={{
              position: 'absolute',
              left: leftTitik,
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: '#FFFFFF',
              borderWidth: 3,
              borderColor: statusColor(statusImt),
            }}
          />
        ) : null}
      </View>
      <View style={{ height: 14, marginTop: 2 }}>
        {lebar > 0
          ? batas.map((b) => {
              const l = Math.min(Math.max(0, (lebar * (b - 15)) / 25 - 7), Math.max(0, lebar - 14));
              return (
                <View key={b} style={{ position: 'absolute', left: l, width: 14 }}>
                  <T style={{ fontSize: 9, color: W.abuTua, textAlign: 'center' }}>{b}</T>
                </View>
              );
            })
          : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T style={{ fontSize: 10, color: W.abuTua, fontWeight: '600' }}>{t('kurang')}</T>
        <T style={{ fontSize: 10, color: W.abuTua, fontWeight: '600' }}>{t('status_normal')}</T>
        <T style={{ fontSize: 10, color: W.abuTua, fontWeight: '600' }}>{t('status_obesitas')}</T>
      </View>
    </View>
  );
};

// Jarak IMT ke rentang normal (18.5 - 24.9). Makin kecil = makin baik
export const jarakNormal = (imt: number): number => (imt < 18.5 ? 18.5 - imt : imt > 24.9 ? imt - 24.9 : 0);

// Perbandingan survei sekarang dengan survei sebelumnya: berat, IMT, dan apakah gizi membaik
export const KartuPerkembangan = ({
  baru,
  lama,
  latar = '#FFFFFF',
}: {
  baru: SurveiModel;
  lama: SurveiModel;
  latar?: string;
}) => {
  const selisihBerat = baru.berat - lama.berat;
  const selisihImt = baru.imt - lama.imt;
  const jarakBaru = jarakNormal(baru.imt);
  const jarakLama = jarakNormal(lama.imt);
  type Info = { kunci: string; ikon: IkonNama; warna: string };
  const info: Info =
    jarakBaru < jarakLama - 0.05
      ? { kunci: 'membaik', ikon: 'trending-up', warna: W.hijau }
      : jarakBaru > jarakLama + 0.05
        ? { kunci: 'memburuk', ikon: 'trending-down', warna: W.merahTua }
        : { kunci: jarakBaru === 0 ? 'normal_tetap' : 'tetap', ikon: 'trending-flat', warna: W.biru };
  const tanda = (selisih: number, satuan: string) =>
    Math.abs(selisih) < 0.05 ? '' : `(${selisih > 0 ? '+' : ''}${selisih.toFixed(1)}${satuan ? ` ${satuan}` : ''})`;
  const baris = (label: string, nilai: string, tk: string) => (
    <View style={{ flexDirection: 'row', paddingVertical: 2 }}>
      <View style={{ width: 100 }}>
        <T style={{ fontWeight: '700', fontSize: 12 }}>{label}</T>
      </View>
      <T style={{ flex: 1, fontSize: 12, color: W.abuTua, fontWeight: '500' }}>{`${nilai} ${tk}`}</T>
    </View>
  );
  return (
    <View style={{ padding: 16, borderRadius: 20, borderWidth: 2, borderColor: info.warna, backgroundColor: latar }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <MaterialIcons name={info.ikon} color={info.warna} size={30} />
        <View style={{ width: 8 }} />
        <T style={{ flex: 1, color: info.warna, fontWeight: '800', fontSize: 16 }}>
          {t(`perkembangan_${info.kunci}`)}
        </T>
      </View>
      <View style={{ height: 8 }} />
      <T style={{ fontSize: 11, color: W.abuTua, fontWeight: '600' }}>
        {`${t('dibanding')} ${lama.hariLalu - baru.hariLalu} ${t('hari_lalu')}`}
      </T>
      <View style={{ height: 8 }} />
      {baris(t('berat_badan'), `${lama.berat.toFixed(1)} → ${baru.berat.toFixed(1)} kg`, tanda(selisihBerat, 'kg'))}
      {baris(t('imt'), `${lama.imt} → ${baru.imt}`, tanda(selisihImt, ''))}
      {baris(t('status_gizi'), `${t(`status_${lama.status}`)} → ${t(`status_${baru.status}`)}`, '')}
    </View>
  );
};

// Latar beranda: langit (krem atau gradasi dari toko) + bukit dengan garis tepi
export const LatarBukit = ({ warna }: { warna?: string[] | null }) => {
  const [ukuran, setUkuran] = useState({ w: 0, h: 0 });
  const { w, h } = ukuran;
  const y = h * 0.34;
  const d =
    w > 0 && h > 0
      ? `M0 ${y + 30} C ${w * 0.2} ${y - 6} ${w * 0.45} ${y + 10} ${w * 0.6} ${y + 28} C ${w * 0.78} ${y + 48} ${w * 0.9} ${y + 8} ${w} ${y - 4} L ${w} ${h} L 0 ${h} Z`
      : '';
  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setUkuran({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {warna && warna.length > 0 ? (
        <LinearGradient colors={warna as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: W.krem }]} />
      )}
      {w > 0 ? (
        <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
          <Path d={d} fill={warna && warna.length > 0 ? 'rgba(0,0,0,0.2)' : '#96AF86'} stroke={W.teks} strokeWidth={3} />
        </Svg>
      ) : null}
    </View>
  );
};

// Kerangka panel: badan berwarna melengkung, lencana ikon di tengah atas, label judul miring
export const PanelKerangka = ({
  warna,
  warnaLencana,
  warnaIkon = '#FFFFFF',
  warnaLabel,
  warnaTeksLabel,
  warnaPanah = '#FFFFFF',
  warnaTepi = '#FFFFFF',
  ikon,
  judul,
  tinggi = 0.76,
  onTutup,
  children,
}: {
  warna: string;
  warnaLencana: string;
  warnaIkon?: string;
  warnaLabel: string;
  warnaTeksLabel: string;
  warnaPanah?: string;
  warnaTepi?: string;
  ikon: IkonNama;
  judul: string;
  tinggi?: number;
  onTutup?: () => void;
  children: React.ReactNode;
}) => {
  const { height: H } = useWindowDimensions();
  const { tutupPanel } = useApp();
  const tinggiPanel = H * tinggi;
  return (
    <View style={{ height: tinggiPanel + 46 }}>
      <View
        style={{
          position: 'absolute',
          top: 46,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: warna,
          borderTopLeftRadius: 38,
          borderTopRightRadius: 38,
        }}
      >
        <View style={{ flex: 1, paddingTop: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', height: 48 }}>
            <Pressable onPress={() => (onTutup ? onTutup() : tutupPanel())} hitSlop={8} style={{ paddingHorizontal: 10, justifyContent: 'center', height: 48 }}>
              <MaterialIcons name="chevron-left" size={34} color={warnaPanah} />
            </Pressable>
            <View style={{ flex: 1 }} />
          </View>
          <View style={{ alignItems: 'flex-start' }}>
            <View style={{ transform: [{ rotate: '-1.72deg' }], backgroundColor: warnaLabel, paddingHorizontal: 22, paddingVertical: 4 }}>
              <T style={{ fontFamily: FONT.judul, fontSize: 30, lineHeight: 34.5, color: warnaTeksLabel }}>{judul}</T>
            </View>
          </View>
          <View style={{ height: 12 }} />
          <View style={{ flex: 1 }}>{children}</View>
        </View>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' }}>
        <View
          style={{
            width: 92,
            height: 92,
            borderRadius: 32,
            backgroundColor: warnaLencana,
            borderWidth: 5,
            borderColor: warnaTepi,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialIcons name={ikon} size={52} color={warnaIkon} />
        </View>
      </View>
    </View>
  );
};

// Layar akhir semua game: kirim skor (0-10) ke server, tampilkan koin yang didapat
export const formatKoin = (nilai: number): string =>
  nilai.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
