import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, LayoutChangeEvent, Pressable, ScrollView, StyleProp, StyleSheet, View, ViewProps, ViewStyle } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { FOTO_MAKANAN, GAMBAR } from '../assets';
import { t } from '../i18n';
import { selesaiGame } from '../services/aktivitas';
import { W, judul } from '../theme';
import type { Makanan } from '../types';
import { T, type IkonNama } from '../ui';
import { ZimoInteraktif } from '../zimo';
import { LatarGame, TEMA, type KunciGame } from './latar';

// Komponen tampilan bersama semua game: garis tepi hitam tebal seperti gambar Zimo.
export const TINTA = '#151515';
const KERTAS = '#FFFBEF';

// ---------- Tombol arkade: turun saat ditekan ----------
export const TombolArcade = ({
  children,
  onTap,
  warna = W.kuning,
  sisi = '#C99A00',
  warnaTeks = TINTA,
  ikon,
  disabled,
  tinggi = 54,
  ukuranTeks = 19,
  style,
}: {
  children?: React.ReactNode;
  onTap?: () => void;
  warna?: string;
  sisi?: string;
  warnaTeks?: string;
  ikon?: IkonNama;
  disabled?: boolean;
  tinggi?: number;
  ukuranTeks?: number;
  style?: StyleProp<ViewStyle>;
}) => (
  <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onTap} style={[{ height: tinggi + 6, opacity: disabled ? 0.5 : 1 }, style]}>
    {({ pressed }) => (
      <>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 6, bottom: 0, borderRadius: 20, backgroundColor: sisi, borderWidth: 3, borderColor: TINTA }} />
        <View
          style={{
            height: tinggi,
            borderRadius: 20,
            borderWidth: 3,
            borderColor: TINTA,
            backgroundColor: warna,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 14,
            transform: [{ translateY: pressed ? 5 : 0 }],
          }}
        >
          {ikon ? <MaterialIcons name={ikon} size={24} color={warnaTeks} style={{ marginRight: children != null ? 8 : 0 }} /> : null}
          {children != null ? (
            <T style={{ ...judul(ukuranTeks, warnaTeks), flexShrink: 1, textAlign: 'center' }} numberOfLines={1} adjustsFontSizeToFit>
              {children}
            </T>
          ) : null}
        </View>
      </>
    )}
  </Pressable>
);

// ---------- Papan skor ----------
export const HudGame = ({
  sisa,
  total,
  poin,
  combo = 0,
  nyawa,
  children,
}: {
  sisa?: number;
  total?: number;
  poin?: number | string;
  combo?: number;
  nyawa?: number;
  children?: React.ReactNode;
}) => {
  const genting = sisa != null && sisa <= 5;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 40, marginBottom: 9 }}>
      {sisa != null && total != null ? (
        <View style={{ flex: 1, height: 34, borderRadius: 17, borderWidth: 3, borderColor: TINTA, backgroundColor: KERTAS, overflow: 'hidden', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.max(0, Math.min(1, sisa / total)) * 100}%`, backgroundColor: genting ? '#FF7B7F' : W.kuning }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 7 }}>
            <MaterialIcons name="timer" size={18} color={TINTA} />
            <T style={{ ...judul(17, TINTA), marginLeft: 4 }}>{String(sisa)}</T>
          </View>
        </View>
      ) : null}
      {poin != null ? (
        <View style={{ height: 34, minWidth: 66, marginLeft: sisa != null ? 8 : 0, paddingHorizontal: 10, borderRadius: 17, borderWidth: 3, borderColor: TINTA, backgroundColor: KERTAS, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name="star" size={19} color="#F0A800" />
          <T style={{ ...judul(17, TINTA), marginLeft: 3 }}>{String(poin)}</T>
        </View>
      ) : null}
      {children}
      {combo >= 2 ? (
        <Pop kunci={combo} style={{ marginLeft: 8 }}>
          <View style={{ height: 34, paddingHorizontal: 10, borderRadius: 17, borderWidth: 3, borderColor: TINTA, backgroundColor: '#FF7A2F', justifyContent: 'center', transform: [{ rotate: '-4deg' }] }}>
            <T style={judul(17, '#FFFFFF')}>{`x${combo}`}</T>
          </View>
        </Pop>
      ) : null}
      {nyawa != null ? (
        <View style={{ flexDirection: 'row', marginLeft: 8 }} accessibilityLabel={`${nyawa} / 3`}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ width: 23, height: 25, alignItems: 'center', justifyContent: 'center' }}>
              <MaterialIcons name="favorite" size={25} color={TINTA} style={{ position: 'absolute' }} />
              <MaterialIcons name="favorite" size={18} color={i < nyawa ? '#FF5964' : '#8C8794'} />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
};

// Membal setiap kali kunci berubah
export const Pop = ({ kunci, children, style }: { kunci: string | number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) => {
  const skala = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    skala.setValue(0.8);
    Animated.spring(skala, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
  }, [kunci, skala]);
  return <Animated.View style={[style, { transform: [{ scale: skala }] }]}>{children}</Animated.View>;
};

// Papan misi di atas arena
export const PapanMisi = ({ kunci, ikon, emoji, judul: teks, isi, kanan }: { kunci: KunciGame; ikon?: IkonNama; emoji?: string; judul: string; isi?: string; kanan?: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', padding: 8, marginBottom: 9, borderRadius: 18, backgroundColor: TEMA[kunci].gelap }}>
    <View style={{ width: 42, height: 42, borderRadius: 13, borderWidth: 3, borderColor: TINTA, backgroundColor: TEMA[kunci].terang, alignItems: 'center', justifyContent: 'center' }}>
      {emoji != null ? <T style={{ fontSize: 22, lineHeight: 28 }}>{emoji}</T> : <MaterialIcons name={ikon ?? 'flag'} size={25} color={TINTA} />}
    </View>
    <View style={{ flex: 1, marginLeft: 10 }}>
      <T style={judul(17, '#FFFFFF')} numberOfLines={1} adjustsFontSizeToFit>{teks}</T>
      {isi ? <T style={{ color: '#FFFFFF', opacity: 0.85, fontSize: 11, lineHeight: 15, fontWeight: '600' }} numberOfLines={2}>{isi}</T> : null}
    </View>
    {kanan}
  </View>
);

// Bingkai tempat bermain dengan dunia game di belakangnya. tinggi = ukuran tetap, tanpa itu mengisi ruang
export const Arena = forwardRef<View, ViewProps & { kunci?: KunciGame; tinggi?: number; onLayout?: (e: LayoutChangeEvent) => void }>(({ kunci, tinggi, children, style, ...sisa }, ref) => (
  <View style={[tinggi != null ? { height: tinggi } : { flex: 1 }, { borderRadius: 26, borderWidth: 3, borderColor: TINTA, overflow: 'hidden', backgroundColor: TINTA }, style]}>
    <View ref={ref} style={{ flex: 1, overflow: 'hidden', borderRadius: 22 }} {...sisa}>
      {kunci ? <LatarGame kunci={kunci} /> : null}
      {children}
    </View>
  </View>
));
Arena.displayName = 'Arena';

// ---------- Makanan: foto asli dalam bingkai bulat, emoji kalau fotonya tidak ada ----------
export const FotoMakanan = React.memo(({ makanan, ukuran, sudut, tepi = 3 }: { makanan: Makanan; ukuran: number; sudut?: number; tepi?: number }) => {
  const foto = FOTO_MAKANAN[makanan.foto];
  return (
    <View style={{ width: ukuran, height: ukuran, borderRadius: sudut ?? ukuran / 2, borderWidth: tepi, borderColor: TINTA, backgroundColor: '#FFFFFF', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      {foto ? <Image source={foto} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <T style={{ fontSize: ukuran * 0.5, lineHeight: ukuran * 0.64 }}>{makanan.ikon || '🍽️'}</T>}
    </View>
  );
});
FotoMakanan.displayName = 'FotoMakanan';

// ---------- Layar pembuka ----------
export const SampulGame = ({
  kunci,
  judul: teks,
  hint,
  tombol,
  ikon = 'play-arrow',
  onMulai,
  info = [],
  children,
}: {
  kunci: KunciGame;
  judul: string;
  hint: string;
  tombol: string;
  ikon?: IkonNama;
  onMulai: () => void;
  info?: { ikon: IkonNama; teks: string }[];
  children?: React.ReactNode;
}) => (
  <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingBottom: 14 }}>
      <View style={{ flexGrow: 1, minHeight: 236, maxHeight: 340, borderRadius: 26, borderWidth: 3, borderColor: TINTA, overflow: 'hidden', backgroundColor: TEMA[kunci].gelap }}>
        <LatarGame kunci={kunci} />
        <View style={{ position: 'absolute', left: 24, right: 24, bottom: 8 }}>
          <ZimoInteraktif tinggi={184} mode="panggung" naikBalon={44} />
        </View>
      </View>
      <T style={{ ...judul(25, '#FFFFFF'), textAlign: 'center', marginTop: 14 }}>{teks}</T>
      <T style={{ color: '#FFFFFF', fontSize: 13, lineHeight: 19.5, fontWeight: '500', textAlign: 'center', marginTop: 6 }}>{hint}</T>
      {info.length > 0 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', marginTop: 10 }}>
          {info.map((i) => (
            <View key={i.teks} style={{ flexDirection: 'row', alignItems: 'center', margin: 4, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 14, backgroundColor: TEMA[kunci].gelap }}>
              <MaterialIcons name={i.ikon} size={17} color={TEMA[kunci].terang} />
              <T style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700', marginLeft: 5 }}>{i.teks}</T>
            </View>
          ))}
        </View>
      ) : null}
      {children}
    </ScrollView>
    <TombolArcade onTap={onMulai} ikon={ikon}>{tombol}</TombolArcade>
  </View>
);

// ---------- Layar hasil: bintang, skor, dan koin ----------
const WARNA_PITA = ['#FFE600', '#FF5964', '#5BB8E8', '#8BE08A', '#FFFFFF', '#F29CC0'];

const Pita = () => {
  const jatuh = useRef(new Animated.Value(0)).current;
  const pita = useMemo(
    () => Array.from({ length: 26 }, (_, i) => ({ x: (i * 37) % 100, mulai: ((i * 53) % 60) / 100, putar: (i % 2 ? 1 : -1) * (180 + ((i * 71) % 360)), warna: WARNA_PITA[i % WARNA_PITA.length] })),
    [],
  );
  useEffect(() => {
    Animated.timing(jatuh, { toValue: 1.6, duration: 3400, easing: Easing.linear, useNativeDriver: true }).start();
  }, [jatuh]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pita.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: `${p.x}%`,
            top: -20,
            width: 9,
            height: 15,
            borderRadius: 2,
            backgroundColor: p.warna,
            transform: [
              { translateY: jatuh.interpolate({ inputRange: [p.mulai, p.mulai + 1], outputRange: [0, 760], extrapolate: 'clamp' }) },
              { rotate: jatuh.interpolate({ inputRange: [p.mulai, p.mulai + 1], outputRange: ['0deg', `${p.putar}deg`], extrapolate: 'clamp' }) },
            ],
          }}
        />
      ))}
    </View>
  );
};

const BintangHasil = ({ dapat, urutan }: { dapat: boolean; urutan: number }) => {
  const skala = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([Animated.delay(200 + urutan * 220), Animated.spring(skala, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true })]).start();
  }, [skala, urutan]);
  const besar = urutan === 1 ? 92 : 70;
  return (
    <Animated.View style={{ width: besar, height: besar, marginTop: urutan === 1 ? 0 : 20, alignItems: 'center', justifyContent: 'center', transform: [{ scale: skala }, { rotate: `${(urutan - 1) * 12}deg` }] }}>
      <MaterialIcons name="star" size={besar} color={TINTA} style={{ position: 'absolute' }} />
      <MaterialIcons name="star" size={besar * 0.76} color={dapat ? W.kuning : '#8C8794'} />
    </Animated.View>
  );
};

export const HasilGame = ({ skor, onSelesai }: { skor: number; onSelesai: () => void }) => {
  const [koin, setKoin] = useState<number | null>(null);
  useEffect(() => {
    let aktif = true;
    selesaiGame(skor).then((n) => {
      if (aktif) setKoin(n);
    });
    return () => {
      aktif = false;
    };
  }, [skor]);
  const bintang = skor >= 9 ? 3 : skor >= 6 ? 2 : skor >= 3 ? 1 : 0;
  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      {skor >= 6 ? <Pita /> : null}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
        <View style={{ flexDirection: 'row' }}>
          {[0, 1, 2].map((i) => (
            <BintangHasil key={i} urutan={i} dapat={i < bintang} />
          ))}
        </View>
        <Image source={skor >= 6 ? GAMBAR.zimo_semangat : GAMBAR.zimo_sedih} style={{ width: 200, height: 190, marginTop: 8 }} resizeMode="contain" />
        <T style={{ ...judul(56, '#FFFFFF'), marginTop: 10 }}>{`${skor} / 10`}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, height: 40, paddingHorizontal: 16, borderRadius: 20, borderWidth: 3, borderColor: TINTA, backgroundColor: KERTAS }}>
          <MaterialIcons name="monetization-on" size={21} color="#E0A100" />
          <T style={{ ...judul(17, TINTA), marginLeft: 6 }}>{koin != null ? t('dapat_koin', { n: String(koin) }) : '...'}</T>
        </View>
      </View>
      <TombolArcade onTap={onSelesai} ikon="check" style={{ zIndex: 1 }}>{t('selesai')}</TombolArcade>
    </View>
  );
};
