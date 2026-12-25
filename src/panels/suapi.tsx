import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, ScrollView, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { FotoMakanan, Pop } from '../games/desain';
import { t } from '../i18n';
import { makananSehat, namaMakanan } from '../services/beranda';
import { W } from '../theme';
import type { Makanan, PakaiBaju } from '../types';
import { T } from '../ui';
import { PanelKerangka } from '../widgets';
import { Zimo3D, type KendaliZimo } from '../zimo3d/Zimo3D';

export const KATEGORI = ['buah', 'sayur', 'karbo', 'protein', 'minuman', 'camilan'];

const PIRING = 92;
const KENYANG = 6; // suapan sampai Zimo kenyang
const LAMA_KUNYAH = 1700;

// Suapi Zimo: pilih makanan di bawah, geser ke mulutnya atau ketuk.
// Hanya bermain, tidak dicatat sebagai makanan pengguna.
export const SuapiPanel = ({ daftar, awal, baju, status }: { daftar: Makanan[]; awal?: Makanan; baju: PakaiBaju[]; status?: string }) => {
  const [kategori, setKategori] = useState(awal?.kategori ?? 'buah');
  const [makanan, setMakanan] = useState<Makanan | undefined>(awal ?? daftar.find((m) => m.kategori === 'buah') ?? daftar[0]);
  const [balon, setBalon] = useState<string | null>(t('suapi_lapar'));
  const [suapan, setSuapan] = useState(0);
  const [panggung, setPanggung] = useState(0);
  const zimo = useRef<KendaliZimo | null>(null);
  const sibuk = useRef(false);
  const geser = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const besar = useRef(new Animated.Value(1)).current;
  const timer = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timer.current.forEach(clearTimeout), []);
  const nanti = (ms: number, fn: () => void) => timer.current.push(setTimeout(fn, ms));

  // Mulut Zimo ada di sekitar dua pertiga tinggi badannya
  const tinggiZimo = Math.max(120, Math.min(300, (panggung - PIRING - 10) / 1.16));
  const jarakMulut = 8 + PIRING / 2 + tinggiZimo * 0.63;

  const suapi = () => {
    if (sibuk.current || makanan == null) return;
    sibuk.current = true;
    zimo.current?.mangap(true);
    setBalon(t('suapi_aaa'));
    Animated.parallel([
      Animated.timing(geser, { toValue: { x: 0, y: -jarakMulut }, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(besar, { toValue: 0.12, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      zimo.current?.makan();
      setBalon(t('suapi_nyam'));
      besar.setValue(0);
      geser.setValue({ x: 0, y: 0 });
      nanti(LAMA_KUNYAH, () => {
        const n = suapan + 1;
        const penuh = n >= KENYANG;
        setSuapan(n);
        setBalon(t(penuh ? 'suapi_kenyang' : makananSehat(makanan) ? `suapi_${makanan.kategori}` : 'suapi_kurang'));
        if (penuh) {
          zimo.current?.reaksi('semangat');
          nanti(2600, () => {
            setSuapan(0);
            setBalon(null);
          });
        }
        Animated.spring(besar, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }).start();
        sibuk.current = false;
      });
    });
  };

  const aksi = useRef({ suapi, jarakMulut });
  aksi.current = { suapi, jarakMulut };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !sibuk.current,
      onMoveShouldSetPanResponder: () => !sibuk.current,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        if (sibuk.current) return;
        geser.setValue({ x: g.dx, y: g.dy });
        zimo.current?.mangap(g.dy < -aksi.current.jarakMulut * 0.3);
      },
      onPanResponderRelease: (_, g) => {
        const ketuk = Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8;
        const kena = g.dy < -aksi.current.jarakMulut * 0.5 && Math.abs(g.dx) < 110;
        if (ketuk || kena) return aksi.current.suapi();
        zimo.current?.mangap(false);
        Animated.spring(geser, { toValue: { x: 0, y: 0 }, friction: 6, useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () => {
        zimo.current?.mangap(false);
        Animated.spring(geser, { toValue: { x: 0, y: 0 }, friction: 6, useNativeDriver: true }).start();
      },
    }),
  ).current;

  return (
    <PanelKerangka warna={W.hijau} warnaLencana={W.kuning} warnaIkon={W.biru} warnaLabel={W.kuning} warnaTeksLabel={W.hijauTua} ikon="restaurant" judul={t('suapi_judul')} tinggi={0.86}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18 }}>
        <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13, marginRight: 10 }}>{t('suapi_kenyang_label')}</T>
        <View style={{ flex: 1, flexDirection: 'row' }} accessibilityLabel={`${t('suapi_kenyang_label')} ${suapan}/${KENYANG}`}>
          {Array.from({ length: KENYANG }).map((_, i) => (
            <View key={i} style={{ flex: 1, height: 14, marginLeft: i === 0 ? 0 : 5, borderRadius: 7, backgroundColor: i < suapan ? W.kuning : 'rgba(0,0,0,0.2)' }} />
          ))}
        </View>
      </View>
      <View style={{ flex: 1 }} onLayout={(e) => setPanggung(e.nativeEvent.layout.height)}>
        {panggung > 0 ? (
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: PIRING + 14, alignItems: 'center' }}>
            <Zimo3D tinggi={tinggiZimo} baju={baju} status={status} balon={balon} kendali={zimo} />
          </View>
        ) : null}
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 4, alignItems: 'center' }}>
          <View style={{ width: PIRING + 34, height: PIRING, borderRadius: PIRING / 2, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ position: 'absolute', left: 7, right: 7, top: 7, bottom: 7, borderRadius: PIRING / 2, backgroundColor: '#E9F2F5' }} />
            {makanan != null ? (
              <Animated.View
                accessibilityRole="button"
                accessibilityLabel={`${t('suapi_tombol')}: ${namaMakanan(makanan)}`}
                {...pan.panHandlers}
                style={[{ transform: [...geser.getTranslateTransform(), { scale: besar }] }, Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'grab' } as any) : null]}
              >
                <Pop kunci={makanan.id}>
                  <FotoMakanan makanan={makanan} ukuran={PIRING - 20} />
                </Pop>
              </Animated.View>
            ) : null}
          </View>
        </View>
      </View>
      <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13, textAlign: 'center', marginTop: 4, marginBottom: 8 }}>{t('suapi_petunjuk')}</T>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14 }}>
          {KATEGORI.map((k) => (
            <Pressable key={k} onPress={() => setKategori(k)} style={{ height: 34, justifyContent: 'center', paddingHorizontal: 13, borderRadius: 17, marginHorizontal: 4, backgroundColor: kategori === k ? W.kuning : W.hijauTua }}>
              <T style={{ color: kategori === k ? W.teks : '#FFFFFF', fontWeight: '700', fontSize: 12.5 }}>{t(`kat_${k}`)}</T>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <View>
        <ScrollView key={kategori} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 10 }}>
          {daftar
            .filter((m) => m.kategori === kategori)
            .map((m) => (
              <Pressable
                key={m.id}
                onPress={() => {
                  if (!sibuk.current) setMakanan(m);
                }}
                style={{ width: 78, alignItems: 'center' }}
              >
                <View style={{ padding: 3, borderRadius: 34, backgroundColor: makanan?.id === m.id ? W.kuning : 'transparent' }}>
                  <FotoMakanan makanan={m} ukuran={60} tepi={2} />
                </View>
                <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 11, marginTop: 3 }} numberOfLines={1}>{namaMakanan(m)}</T>
              </Pressable>
            ))}
        </ScrollView>
      </View>
      <T style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '500', textAlign: 'center', marginTop: 9, marginBottom: 14 }}>{t('suapi_catatan')}</T>
    </PanelKerangka>
  );
};
