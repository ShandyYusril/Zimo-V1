import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { GAMBAR } from '../assets';
import { useApp } from '../context';
import { t } from '../i18n';
import { AppConfig, muatToken } from '../services/api';
import { authState, login, loginGoogle, loginGoogleToken, muatGoogleWeb, pulihkanSesi, register, setAuthUser, sudahLogin } from '../services/auth';
import { bahasaState, gantiBahasa } from '../services/bahasa';
import { bacaCache, muatCache } from '../services/cache';
import { FONT, W } from '../theme';
import type { BerandaModel } from '../types';
import { Aman, Bendera, BouncyTap, IkonNama, Input, T, Tombol } from '../ui';
import { PilihanTombol } from '../widgets';

const delay = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));

// ---------- Splash ----------
export const SplashScreen = () => {
  const { go } = useApp();
  const skala = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(skala, { toValue: 1, duration: 700, easing: Easing.out(Easing.elastic(1)), useNativeDriver: true }).start();
    Animated.timing(fade, { toValue: 1, duration: 500, delay: 500, useNativeDriver: true }).start();
    let aktif = true;
    (async () => {
      await Promise.all([muatToken(), muatCache()]);
      const beranda = bacaCache<BerandaModel>('beranda');
      const cek = pulihkanSesi();
      if (beranda != null && sudahLogin()) {
        // Pernah masuk: langsung ke beranda, sesi dicek di belakang layar
        setAuthUser(beranda.data.user);
        cek.then(() => {
          if (!sudahLogin()) go('login');
        });
        await delay(1100);
      } else {
        await Promise.all([cek, delay(1100)]);
      }
      if (!aktif) return;
      if (!bahasaState.sudahPilih) return go('bahasa');
      if (!sudahLogin()) return go('login');
      // user null = server mati saat buka aplikasi, anggap sudah survei supaya tidak terjebak di survei
      go(authState.user?.sudahSurvei === false ? 'salam' : 'home');
    })();
    return () => {
      aktif = false;
    };
  }, [go, skala, fade]);

  return (
    <View style={{ flex: 1, backgroundColor: W.hijau, alignItems: 'center', justifyContent: 'center' }}>
      <StatusBar barStyle="light-content" />
      <Animated.Text
        style={{
          fontFamily: FONT.judul,
          fontSize: 96,
          lineHeight: 110,
          color: '#FFFFFF',
          transform: [{ scale: skala }],
        }}
      >
        Zimo
      </Animated.Text>
      <Animated.Text style={{ opacity: fade, color: '#FFFFFF', fontSize: 22, fontWeight: '600' }}>
        {t('tagline')}
      </Animated.Text>
    </View>
  );
};

// ---------- Bahasa ----------
export const BahasaScreen = () => {
  const { go } = useApp();
  const pilih = async (kode: 'id' | 'en') => {
    await gantiBahasa(kode, false);
    go(sudahLogin() ? 'home' : 'login');
  };
  return (
    <Aman>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 48 }}>
        <T style={{ fontFamily: FONT.judul, fontSize: 36, lineHeight: 41, color: W.hijauTua, textAlign: 'center' }}>
          Pilih Bahasa
        </T>
        <T style={{ fontFamily: FONT.judul, fontSize: 26, lineHeight: 30, color: W.hijau, textAlign: 'center' }}>
          Choose Language
        </T>
        <View style={{ height: 12 }} />
        <Image source={GAMBAR.zimo_lambai} style={{ height: 190 }} resizeMode="contain" />
        <View style={{ height: 24 }} />
        <View style={{ alignSelf: 'stretch' }}>
          <PilihanTombol teks="Bahasa Indonesia" dipilih depan={<Bendera kode="id" ukuran={22} />} onTap={() => pilih('id')} />
        </View>
        <View style={{ height: 14 }} />
        <View style={{ alignSelf: 'stretch' }}>
          <PilihanTombol teks="English" dipilih={false} depan={<Bendera kode="en" ukuran={22} />} onTap={() => pilih('en')} />
        </View>
      </View>
    </Aman>
  );
};

// ---------- Kerangka auth ----------
const KolomAuth = ({
  nilai,
  onChange,
  hint,
  ikon,
  rahasia,
  tampilRahasia,
  onToggleRahasia,
  tipe,
  onSubmit,
  kapital,
}: {
  nilai: string;
  onChange: (v: string) => void;
  hint: string;
  ikon: IkonNama;
  rahasia?: boolean;
  tampilRahasia?: boolean;
  onToggleRahasia?: () => void;
  tipe?: any;
  onSubmit?: () => void;
  kapital?: any;
}) => {
  const [fokus, setFokus] = useState(false);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        borderWidth: fokus ? 2 : 1,
        borderColor: fokus ? W.hijau : '#E0DDD0',
        paddingHorizontal: 18,
      }}
    >
      <MaterialIcons name={ikon} size={22} color={W.hijau} />
      <Input
        value={nilai}
        onChangeText={onChange}
        placeholder={hint}
        secureTextEntry={rahasia && !tampilRahasia}
        keyboardType={tipe}
        autoCapitalize={kapital}
        onSubmitEditing={onSubmit}
        onFocus={() => setFokus(true)}
        onBlur={() => setFokus(false)}
        placeholderTextColor={W.abuTua}
        style={{ flex: 1, fontSize: 15, color: W.teks, paddingVertical: Platform.OS === 'ios' ? 15 : 11, paddingHorizontal: 10 }}
      />
      {rahasia && onToggleRahasia ? (
        <BouncyTap onTap={onToggleRahasia}>
          <MaterialIcons name={tampilRahasia ? 'visibility-off' : 'visibility'} size={22} color={W.abuTua} />
        </BouncyTap>
      ) : null}
    </View>
  );
};

// Tombol Google resmi (Google Identity Services) khusus web.
// Native/Expo Go tetap memakai @react-native-google-signin/google-signin.
const TombolGoogleWeb = ({
  onToken,
  onGagal,
}: {
  onToken: (token: string) => void;
  onGagal: () => void;
}) => {
  const wadah = useRef<any>(null);
  const tokenRef = useRef(onToken);
  const gagalRef = useRef(onGagal);
  tokenRef.current = onToken;
  gagalRef.current = onGagal;

  useEffect(() => {
    let batal = false;
    muatGoogleWeb()
      .then((google) => {
        if (batal || wadah.current == null) return;
        google.accounts.id.initialize({
          client_id: AppConfig.googleClientId,
          ux_mode: 'popup',
          itp_support: true,
          callback: (res: any) => {
            const token = res?.credential;
            if (typeof token === 'string' && token.length > 0) tokenRef.current(token);
            else gagalRef.current();
          },
        });
        const el = wadah.current as any;
        el.innerHTML = '';
        google.accounts.id.renderButton(el, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          logo_alignment: 'center',
          width: 300,
        });
      })
      .catch(() => {
        if (!batal) gagalRef.current();
      });
    return () => {
      batal = true;
    };
  }, []);

  return <View ref={wadah} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }} />;
};

const AuthKerangka = ({
  judul,
  isi,
  tanyaAkun,
  tautan,
  onTautan,
}: {
  judul: string;
  isi: React.ReactNode;
  tanyaAkun: string;
  tautan: string;
  onTautan: () => void;
}) => {
  const { go, showSnack } = useApp();
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const melambai = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(melambai, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(melambai, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [melambai]);

  const selesaiGoogle = async (janji: Promise<string | null>) => {
    if (loadingGoogle) return;
    setLoadingGoogle(true);
    const error = await janji;
    setLoadingGoogle(false);
    if (error === null) return go(authState.user?.sudahSurvei ? 'home' : 'salam');
    if (error.length > 0) showSnack(error);
  };

  const keGoogle = () => {
    void selesaiGoogle(loginGoogle());
  };

  const keGoogleToken = (token: string) => {
    void selesaiGoogle(loginGoogleToken(token));
  };

  const translateY = melambai.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });

  return (
    <Aman>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }} keyboardShouldPersistTaps="handled">
          <View style={{ width: '100%', maxWidth: 380, paddingHorizontal: 28, paddingVertical: 16 }}>
            <T style={{ fontFamily: FONT.judul, fontSize: 34, lineHeight: 39, color: W.hijauTua, textAlign: 'center' }}>{judul}</T>
            <View style={{ height: 8 }} />
            <Animated.Image
              source={GAMBAR.zimo_lambai}
              style={{ height: 170, alignSelf: 'center', transform: [{ translateY }] }}
              resizeMode="contain"
            />
            <View style={{ height: 12 }} />
            {isi}
            <View style={{ height: 14 }} />
            {Platform.OS === 'web' ? (
              <View style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
                <TombolGoogleWeb
                  onToken={keGoogleToken}
                  onGagal={() => showSnack(t('google_gagal'))}
                />
                {loadingGoogle ? (
                  <View
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 0,
                      bottom: 0,
                      backgroundColor: 'rgba(255,255,255,0.75)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ActivityIndicator color={W.hijau} />
                  </View>
                ) : null}
              </View>
            ) : (
              <BouncyTap onTap={keGoogle}>
                <View
                  style={{
                    height: 48,
                    backgroundColor: '#FFFFFF',
                    borderRadius: 24,
                    borderWidth: 1.5,
                    borderColor: '#E0DDD0',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {loadingGoogle ? (
                    <ActivityIndicator color={W.hijau} />
                  ) : (
                    <T style={{ fontSize: 22, fontWeight: '800', color: '#4285F4' }}>G</T>
                  )}
                  <View style={{ width: 10 }} />
                  <T style={{ fontWeight: '600', fontSize: 14, color: W.teks }}>{t('login_google')}</T>
                </View>
              </BouncyTap>
            )}
            <View style={{ height: 16 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
              <T style={{ color: W.abuTua, fontWeight: '600', fontSize: 13 }}>{tanyaAkun}</T>
              <View style={{ width: 4 }} />
              <BouncyTap onTap={onTautan}>
                <T style={{ color: W.hijau, fontWeight: '700', fontSize: 13 }}>{tautan}</T>
              </BouncyTap>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Aman>
  );
};

// ---------- Login ----------
export const LoginScreen = () => {
  const { go, showSnack } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [sembunyi, setSembunyi] = useState(true);

  const masuk = async () => {
    if (email.trim().length === 0 || password.length === 0) return showSnack(t('isi_semua'));
    setLoading(true);
    const error = await login(email.trim(), password);
    setLoading(false);
    if (error === null) return go(authState.user?.sudahSurvei ? 'home' : 'salam');
    showSnack(error);
  };

  return (
    <AuthKerangka
      judul={t('login_judul')}
      tanyaAkun={t('belum_punya_akun')}
      tautan={t('daftar')}
      onTautan={() => go('register')}
      isi={
        <>
          <KolomAuth nilai={email} onChange={setEmail} hint={t('email')} ikon="alternate-email" tipe="email-address" onSubmit={masuk} />
          <View style={{ height: 12 }} />
          <KolomAuth
            nilai={password}
            onChange={setPassword}
            hint={t('password')}
            ikon="lock"
            rahasia
            tampilRahasia={!sembunyi}
            onToggleRahasia={() => setSembunyi((s) => !s)}
            onSubmit={masuk}
          />
          <View style={{ height: 18 }} />
          <Tombol onTap={masuk} loading={loading} style={{ alignSelf: 'center' }}>
            {t('masuk')}
          </Tombol>
        </>
      }
    />
  );
};

// ---------- Register ----------
export const RegisterScreen = () => {
  const { go, showSnack } = useApp();
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const daftar = async () => {
    if (nama.trim().length === 0 || email.trim().length === 0 || password.length === 0) return showSnack(t('isi_semua'));
    if (password.length < 8) return showSnack(t('password_pendek'));
    setLoading(true);
    const error = await register(nama.trim(), email.trim(), password);
    setLoading(false);
    if (error === null) return go('salam');
    showSnack(error);
  };

  return (
    <AuthKerangka
      judul={t('register_judul')}
      tanyaAkun={t('sudah_punya_akun')}
      tautan={t('masuk')}
      onTautan={() => go('login')}
      isi={
        <>
          <KolomAuth nilai={nama} onChange={setNama} hint={t('nama')} ikon="person" kapital="words" />
          <View style={{ height: 12 }} />
          <KolomAuth nilai={email} onChange={setEmail} hint={t('email')} ikon="alternate-email" tipe="email-address" />
          <View style={{ height: 12 }} />
          <KolomAuth nilai={password} onChange={setPassword} hint={t('password')} ikon="lock" rahasia onSubmit={daftar} />
          <View style={{ height: 18 }} />
          <Tombol onTap={daftar} loading={loading} style={{ alignSelf: 'center' }}>
            {t('daftar')}
          </Tombol>
        </>
      }
    />
  );
};
