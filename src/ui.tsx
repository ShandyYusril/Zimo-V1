import React, { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  StatusBar,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Svg, { Path, Rect } from 'react-native-svg';

import { FONT, W, fontFamilyForWeight, judul } from './theme';
import { t } from './i18n';
import { useApp } from './context';
import { SafeAreaView } from 'react-native';

// Area aman: SafeAreaView (iOS) + padding status bar (Android)
export const Aman = ({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) => (
  <View style={[{ flex: 1, backgroundColor: W.krem, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0 }, style]}>
    <SafeAreaView style={{ flex: 1 }}>{children}</SafeAreaView>
  </View>
);

// Semua teks memakai Poppins sesuai fontWeight (Lilita One untuk style ber-fontFamily FONT.judul)
export const T = forwardRef<Text, TextProps>((props, ref) => {
  const flat = (StyleSheet.flatten(props.style) ?? {}) as TextStyle;
  const family = flat.fontFamily === FONT.judul ? FONT.judul : fontFamilyForWeight(flat.fontWeight);
  const { fontWeight: _fw, fontFamily: _ff, ...sisa } = flat;
  return <Text ref={ref} {...props} style={[sisa, { fontFamily: family }]} />;
});

export type IkonNama = React.ComponentProps<typeof MaterialIcons>['name'];

// Bendera digambar dengan SVG karena emoji bendera tidak tampil di sebagian Android
export const Bendera = ({ kode, ukuran = 26 }: { kode: 'id' | 'en'; ukuran?: number }) => {
  const t = ukuran;
  const l = Math.round(ukuran * 1.42);
  if (kode === 'id') {
    return (
      <View style={{ width: l, height: t, borderRadius: ukuran * 0.16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(0,0,0,0.14)' }}>
        <View style={{ flex: 1, backgroundColor: '#E31E24' }} />
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />
      </View>
    );
  }
  return (
    <View style={{ width: l, height: t, borderRadius: ukuran * 0.16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(0,0,0,0.14)' }}>
      <Svg width={l} height={t} viewBox="0 0 60 42">
        <Rect x={0} y={0} width={60} height={42} fill="#012169" />
        <Path d="M0 0 L60 42 M60 0 L0 42" stroke="#FFFFFF" strokeWidth={8} />
        <Path d="M0 0 L60 42 M60 0 L0 42" stroke="#C8102E" strokeWidth={3.5} />
        <Path d="M30 0 L30 42 M0 21 L60 21" stroke="#FFFFFF" strokeWidth={13} />
        <Path d="M30 0 L30 42 M0 21 L60 21" stroke="#C8102E" strokeWidth={7.5} />
      </Svg>
    </View>
  );
};

export const TeksIcon = ({
  name,
  size = 24,
  color = W.teks,
}: {
  name: IkonNama;
  size?: number;
  color?: string;
}) => <MaterialIcons name={name} size={size} color={color} />;

// Efek menyusut-membal saat ditekan (BouncyTap Flutter)
export const BouncyTap = ({
  children,
  onTap,
  style,
  disabled,
}: {
  children: React.ReactNode;
  onTap?: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) => {
  const skala = useRef(new Animated.Value(1)).current;
  const tekan = (ke: number) => {
    Animated.timing(skala, {
      toValue: ke,
      duration: 120,
      easing: Easing.out(Easing.back(1.7)),
      useNativeDriver: true,
    }).start();
  };
  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => tekan(0.94)}
      onPressOut={() => tekan(1)}
      onPress={onTap}
      style={style}
    >
      {/* Tombol bertinggi tetap: isinya ikut setinggi itu, kalau tidak isi ber-flex jadi gepeng */}
      <Animated.View style={[{ transform: [{ scale: skala }] }, StyleSheet.flatten(style)?.height != null ? { height: '100%' } : null]}>{children}</Animated.View>
    </Pressable>
  );
};

const spinner = (warna: string, ukuran = 22, tebal = 3) => (
  <ActivityIndicator size={ukuran} color={warna} style={{ transform: [{ scale: ukuran / 22 }] }} />
);

// Tombol hijau bulat (ElevatedButton Flutter)
export const Tombol = ({
  children,
  onTap,
  loading,
  warna = W.hijau,
  warnaTeks = '#FFFFFF',
  style,
  ikon,
  disabled,
}: {
  children?: React.ReactNode;
  onTap?: () => void;
  loading?: boolean;
  warna?: string;
  warnaTeks?: string;
  style?: StyleProp<ViewStyle>;
  ikon?: IkonNama;
  disabled?: boolean;
}) => {
  const mati = disabled || loading;
  return (
    <Pressable
      onPress={mati ? undefined : onTap}
      style={({ pressed }) => [
        {
          minHeight: 48,
          minWidth: 140,
          paddingHorizontal: 24,
          paddingVertical: Platform.OS === 'ios' ? 14 : 12,
          borderRadius: 24,
          backgroundColor: warna,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          opacity: mati ? 0.45 : pressed ? 0.85 : 1,
          elevation: 0,
        },
        style,
      ]}
    >
      {loading ? (
        spinner(warnaTeks)
      ) : (
        <>
          {ikon ? <MaterialIcons name={ikon} size={20} color={warnaTeks} style={{ marginRight: 8 }} /> : null}
          {typeof children === 'string' ? (
            <T style={{ color: warnaTeks, fontWeight: '700', fontSize: 14, textAlign: 'center' }}>
              {children}
            </T>
          ) : (
            children
          )}
        </>
      )}
    </Pressable>
  );
};

// Tombol teks (TextButton Flutter)
export const TombolTeks = ({
  children,
  onTap,
  warna = W.hijau,
  style,
  ikon,
}: {
  children: string;
  onTap?: () => void;
  warna?: string;
  style?: StyleProp<ViewStyle>;
  ikon?: IkonNama;
}) => (
  <Pressable
    onPress={onTap}
    style={({ pressed }) => [
      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, opacity: pressed ? 0.6 : 1 },
      style,
    ]}
  >
    {ikon ? <MaterialIcons name={ikon} size={18} color={warna} style={{ marginRight: 8 }} /> : null}
    <T style={{ color: warna, fontWeight: '700', fontSize: 14 }}>{children}</T>
  </Pressable>
);

// Tombol garis (OutlinedButton Flutter)
export const TombolGaris = ({
  children,
  onTap,
  warna = W.merahTua,
  ikon,
  style,
}: {
  children: string;
  onTap?: () => void;
  warna?: string;
  ikon?: IkonNama;
  style?: StyleProp<ViewStyle>;
}) => (
  <Pressable
    onPress={onTap}
    style={({ pressed }) => [
      {
        minHeight: 48,
        borderRadius: 24,
        borderWidth: 2,
        borderColor: warna,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        paddingHorizontal: 16,
        opacity: pressed ? 0.75 : 1,
      },
      style,
    ]}
  >
    {ikon ? <MaterialIcons name={ikon} size={20} color={warna} style={{ marginRight: 8 }} /> : null}
    <T style={{ color: warna, fontWeight: '700', fontSize: 14 }}>{children}</T>
  </Pressable>
);

// Tombol hijau bulat "Lanjut >" di bawah layar survei
export const TombolLanjut = ({
  onTap,
  teks,
  loading,
}: {
  onTap?: () => void;
  teks?: string;
  loading?: boolean;
}) => (
  <Tombol onTap={onTap} loading={loading}>
    {`${teks ?? t('lanjut')}  ›`}
  </Tombol>
);

// Kolom isian abu berbentuk pil
export const IsianPill = ({
  controller,
  hint,
  tipe,
  maksHuruf,
  rahasia,
  onChanged,
  style,
}: {
  controller: any;
  hint: string;
  tipe?: TextInputProps['keyboardType'];
  maksHuruf?: number;
  rahasia?: boolean;
  onChanged?: (v: string) => void;
  style?: StyleProp<ViewStyle>;
}) => {
  const [fokus, setFokus] = useState(false);
  return (
    <View style={[{ borderRadius: 23, backgroundColor: W.abu, borderWidth: 2, borderColor: fokus ? W.hijau : 'transparent' }, style]}>
      <TextInput
        value={controller.text}
        onChangeText={(v) => {
          controller.text = v;
          onChanged?.(v);
        }}
        keyboardType={tipe}
        secureTextEntry={rahasia}
        maxLength={maksHuruf}
        onFocus={() => setFokus(true)}
        onBlur={() => setFokus(false)}
        placeholder={hint}
        placeholderTextColor={W.abuTua}
        textAlign="center"
        style={{
          fontFamily: FONT.bold,
          fontSize: 18,
          color: W.teks,
          paddingHorizontal: 20,
          paddingVertical: 12,
        }}
      />
    </View>
  );
};

// Input teks biasa dengan font Poppins
export const Input = forwardRef<TextInput, TextInputProps>((props, ref) => {
  const flat = (StyleSheet.flatten(props.style) ?? {}) as TextStyle;
  const family = flat.fontFamily === FONT.judul ? FONT.judul : fontFamilyForWeight(flat.fontWeight);
  const { fontWeight: _fw, fontFamily: _ff, ...sisa } = flat;
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={W.abuTua}
      {...props}
      style={[sisa, { fontFamily: family, color: flat.color ?? W.teks }]}
    />
  );
});

// Efek pudar + geser untuk konten yang berganti (AnimatedSwitcher)
export const gantiKonten = (children: React.ReactNode, kunci: string) => (
  <GantiKonten key={kunci}>{children}</GantiKonten>
);

const GantiKonten = ({ children }: { children: React.ReactNode }) => {
  const op = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(op, { toValue: 1, duration: 250, useNativeDriver: true }).start();
  }, [op]);
  return <Animated.View style={{ flex: 1, opacity: op }}>{children}</Animated.View>;
};
