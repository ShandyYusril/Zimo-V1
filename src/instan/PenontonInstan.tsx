import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';

import { FOTO_MAKANAN } from '../assets';
import { useApp } from '../context';
import { t } from '../i18n';
import { tandaiDilihat } from '../services/instan';
import { FONT, W, judul } from '../theme';
import type { CeritaInstan, Makanan } from '../types';
import { Aman, T } from '../ui';
import {
  inisialNama,
  persenMakro,
  pesanKecocokanInstan,
  rekomendasiGizi,
  sumberFotoInstan,
  waktuRelatif,
  warnaAvatar,
} from './utils';

export const PenontonInstan = ({
  daftar,
  indeksAwal,
  statusGizi,
  makanan,
  onTutup,
  onSuka,
  onKirimBalasan,
  onHapus,
}: {
  daftar: CeritaInstan[];
  indeksAwal: number;
  statusGizi: string | null | undefined;
  makanan: Makanan[];
  onTutup: () => void;
  onSuka: (cerita: CeritaInstan) => void;
  onKirimBalasan: (temanId: number, isi: string, instanId: number | string) => Promise<void>;
  onHapus: (cerita: CeritaInstan) => void;
}) => {
  const { showSnack } = useApp();
  const [indeks, setIndeks] = useState(() => Math.min(Math.max(0, indeksAwal), Math.max(0, daftar.length - 1)));
  const [balas, setBalas] = useState('');
  const [mengirim, setMengirim] = useState(false);
  const progres = useRef(new Animated.Value(0)).current;
  const aksiRef = useRef<{ lanjut: () => void; mundur: () => void }>({ lanjut: () => {}, mundur: () => {} });

  useEffect(() => {
    if (daftar.length === 0) return;
    setIndeks((i) => Math.min(i, daftar.length - 1));
  }, [daftar.length]);

  const cerita = daftar[indeks];

  const lanjut = useCallback(() => {
    if (indeks + 1 < daftar.length) setIndeks(indeks + 1);
    else onTutup();
  }, [indeks, daftar.length, onTutup]);

  const mundur = useCallback(() => {
    if (indeks > 0) setIndeks(indeks - 1);
  }, [indeks]);

  aksiRef.current = { lanjut, mundur };

  // Reset input & progres saat pindah cerita
  useEffect(() => {
    setBalas('');
  }, [cerita?.id]);

  useEffect(() => {
    progres.setValue(0);
    if (!cerita) return;
    const anim = Animated.timing(progres, {
      toValue: 1,
      duration: 7000,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    anim.start(({ finished }) => {
      if (finished) aksiRef.current.lanjut();
    });
    return () => anim.stop();
  }, [indeks, cerita?.id, progres]);

  useEffect(() => {
    if (cerita && !cerita.saya) {
      tandaiDilihat(cerita).catch(() => {});
    }
  }, [cerita?.id]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 18 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderRelease: (_, g) => {
          if (g.dx < -52) aksiRef.current.lanjut();
          else if (g.dx > 52) aksiRef.current.mundur();
        },
      }),
    [],
  );

  if (!cerita) return null;

  const av = warnaAvatar(cerita.penulis.id);
  const gizi = cerita.gizi;
  const persen = persenMakro(gizi);
  const rekomendasi = rekomendasiGizi(statusGizi, makanan);
  const saran = rekomendasi.daftar.slice(0, 5);

  const kirimBalasan = async () => {
    const teks = balas.trim();
    if (teks === '' || mengirim) return;
    setMengirim(true);
    try {
      await onKirimBalasan(cerita.penulis.id, teks, cerita.id);
      setBalas('');
      showSnack(t('instan_balasan_terkirim'));
    } catch (e: any) {
      showSnack(String(e?.message ?? t('instan_gagal_balas')));
    } finally {
      setMengirim(false);
    }
  };

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 60, backgroundColor: '#17130E' }]}>
      <Aman style={{ backgroundColor: '#17130E' }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={{ flex: 1 }} {...pan.panHandlers}>
            <Image source={sumberFotoInstan(cerita)} style={StyleSheet.absoluteFill} resizeMode="cover" />
            <LinearGradient
              colors={['rgba(10,8,5,0.78)', 'rgba(10,8,5,0.05)', 'rgba(10,8,5,0.10)', 'rgba(10,8,5,0.94)']}
              locations={[0, 0.26, 0.52, 1]}
              style={StyleSheet.absoluteFill}
            />

            {/* Zona ketuk kiri / kanan untuk pindah cerita */}
            <Pressable
              onPress={() => aksiRef.current.mundur()}
              style={{ position: 'absolute', left: 0, top: 100, bottom: 310, width: '30%', zIndex: 1 }}
            />
            <Pressable
              onPress={() => aksiRef.current.lanjut()}
              style={{ position: 'absolute', right: 0, top: 100, bottom: 310, width: '30%', zIndex: 1 }}
            />

            <View style={{ flex: 1, zIndex: 2 }} pointerEvents="box-none">
              {/* Progres + header */}
              <View style={{ paddingHorizontal: 8, paddingTop: 6 }}>
                <View style={{ flexDirection: 'row', marginHorizontal: 2 }}>
                  {daftar.map((_, i) => (
                    <View
                      key={i}
                      style={{
                        flex: 1,
                        height: 3.5,
                        borderRadius: 2,
                        marginHorizontal: 2,
                        backgroundColor: 'rgba(255,255,255,0.28)',
                        overflow: 'hidden',
                      }}
                    >
                      {i < indeks ? (
                        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />
                      ) : i === indeks ? (
                        <Animated.View
                          style={{
                            height: 3.5,
                            backgroundColor: '#FFFFFF',
                            width: progres.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                          }}
                        />
                      ) : null}
                    </View>
                  ))}
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, paddingTop: 10 }}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: av.latar,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 2,
                      borderColor: 'rgba(255,255,255,0.86)',
                    }}
                  >
                    <T style={{ fontFamily: FONT.bold, fontSize: 14, color: av.teks }}>
                      {inisialNama(cerita.penulis.nama, cerita.penulis.namaKarakter)}
                    </T>
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14 }} numberOfLines={1}>
                      {cerita.penulis.namaKarakter || cerita.penulis.nama}
                    </T>
                    <T style={{ color: 'rgba(255,255,255,0.74)', fontSize: 11, fontWeight: '500', marginTop: 1 }}>
                      {`${waktuRelatif(cerita.dibuat)}  ·  ${t('instan_dari_foto')}`}
                    </T>
                  </View>
                  {cerita.saya ? (
                    <Pressable
                      onPress={() => onHapus(cerita)}
                      hitSlop={10}
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: 'rgba(0,0,0,0.28)',
                        marginRight: 6,
                      }}
                    >
                      <MaterialIcons name="delete-outline" size={21} color="#FFFFFF" />
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={onTutup}
                    hitSlop={10}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: 'rgba(0,0,0,0.28)',
                    }}
                  >
                    <MaterialIcons name="close" size={24} color="#FFFFFF" />
                  </Pressable>
                </View>
              </View>

              {/* Konten bawah */}
              <View style={{ flex: 1 }} pointerEvents="box-none" />
              <View style={{ paddingHorizontal: 12, paddingBottom: 8 }} pointerEvents="box-none">
                <View style={{ paddingHorizontal: 4, marginBottom: 9 }}>
                  <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15, lineHeight: 20.5 }}>{cerita.caption}</T>
                  {cerita.items.length > 0 ? (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 7 }}>
                      {cerita.items.map((it) => (
                        <View
                          key={`${it.nama}-${it.gram}`}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            backgroundColor: 'rgba(20,17,12,0.55)',
                            borderRadius: 12,
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            marginRight: 6,
                            borderWidth: 1,
                            borderColor: 'rgba(255,255,255,0.16)',
                          }}
                        >
                          <T style={{ color: '#FFE600', fontWeight: '700', fontSize: 10.5 }}>{it.nama}</T>
                          <T style={{ color: 'rgba(255,255,255,0.8)', fontSize: 10.5, marginLeft: 4 }}>{`${it.gram} gr`}</T>
                        </View>
                      ))}
                    </ScrollView>
                  ) : null}
                </View>

                <View
                  style={{
                    backgroundColor: '#FFFDF5',
                    borderRadius: 24,
                    paddingHorizontal: 14,
                    paddingTop: 12,
                    paddingBottom: 12,
                    borderWidth: 1.5,
                    borderColor: 'rgba(17,17,17,0.06)',
                    shadowColor: '#000000',
                    shadowOpacity: 0.28,
                    shadowRadius: 16,
                    shadowOffset: { width: 0, height: 7 },
                    elevation: 10,
                  }}
                >
                  {/* Judul + kalori */}
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 10,
                        backgroundColor: W.hijau,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialIcons name="restaurant-menu" size={17} color="#FFFFFF" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <T style={{ fontWeight: '700', fontSize: 13, color: W.teks }}>{t('instan_kandungan')}</T>
                      <T style={{ fontSize: 10, color: W.abuTua, fontWeight: '600', marginTop: 1 }}>{t('instan_perkiraan')}</T>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                      <T style={judul(31, W.hijauTua)}>{String(gizi.kalori)}</T>
                      <T style={{ fontSize: 11, fontWeight: '700', color: W.hijauTua, marginBottom: 5, marginLeft: 3 }}>
                        {t('kkal')}
                      </T>
                    </View>
                  </View>

                  {/* Makro */}
                  <View style={{ flexDirection: 'row', marginTop: 9 }}>
                    {[
                      { label: t('protein'), nilai: gizi.protein, warna: W.biru },
                      { label: t('lemak'), nilai: gizi.lemak, warna: W.hijau },
                      { label: t('karbo'), nilai: gizi.karbo, warna: W.emas },
                    ].map((m, i) => (
                      <View
                        key={m.label}
                        style={{
                          flex: 1,
                          backgroundColor: '#F5F1E3',
                          borderRadius: 12,
                          paddingVertical: 6,
                          alignItems: 'center',
                          marginLeft: i === 0 ? 0 : 6,
                        }}
                      >
                        <T style={{ fontSize: 9.5, fontWeight: '700', color: W.abuTua }}>{m.label}</T>
                        <T style={{ fontSize: 13, fontWeight: '700', color: m.warna, marginTop: 1 }}>
                          {`${Math.round(m.nilai)}g`}
                        </T>
                      </View>
                    ))}
                  </View>
                  <View style={{ height: 6, borderRadius: 3, overflow: 'hidden', flexDirection: 'row', marginTop: 7, backgroundColor: '#ECE7D7' }}>
                    <View style={{ flex: persen.karbo, backgroundColor: W.emas }} />
                    <View style={{ flex: persen.lemak, backgroundColor: W.hijau }} />
                    <View style={{ flex: persen.protein, backgroundColor: W.biru }} />
                  </View>

                  {/* Saran buat kondisi gizi penonton */}
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#EEF5DA',
                      borderRadius: 14,
                      paddingHorizontal: 9,
                      paddingVertical: 7,
                      marginTop: 9,
                    }}
                  >
                    <Image source={require('../../assets/images/zimo_semangat.png')} style={{ width: 32, height: 32 }} resizeMode="contain" />
                    <T style={{ flex: 1, fontSize: 10.5, lineHeight: 14.5, fontWeight: '600', color: '#35451C', marginLeft: 7 }}>
                      {pesanKecocokanInstan(statusGizi, gizi.kalori)}
                    </T>
                  </View>

                  {/* Rekomendasi makanan sesuai status */}
                  {saran.length > 0 ? (
                    <View style={{ marginTop: 8 }}>
                      <T style={{ fontSize: 10, fontWeight: '700', color: W.abuTua, marginBottom: 5 }}>
                        {t('instan_rekomendasi_kamu')}
                      </T>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {saran.map((r) => (
                          <View
                            key={r.makanan.id}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              backgroundColor: '#FFFFFF',
                              borderRadius: 14,
                              borderWidth: 1,
                              borderColor: '#E6E1CE',
                              padding: 4,
                              paddingRight: 10,
                              marginRight: 7,
                            }}
                          >
                            {FOTO_MAKANAN[r.makanan.foto] ? (
                              <Image source={FOTO_MAKANAN[r.makanan.foto]} style={{ width: 30, height: 30, borderRadius: 10 }} />
                            ) : null}
                            <View style={{ marginLeft: 6 }}>
                              <T style={{ fontSize: 10.5, fontWeight: '700', color: W.teks }}>{r.makanan.namaId}</T>
                              <T style={{ fontSize: 8.5, fontWeight: '600', color: W.abuTua }}>{`${Math.round(r.makanan.kalori)} ${t('kkal')}/100g`}</T>
                            </View>
                          </View>
                        ))}
                      </ScrollView>
                    </View>
                  ) : null}

                  {/* Aksi suka & balas */}
                  {cerita.saya ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10 }}>
                      <MaterialIcons name="auto-awesome" size={15} color={W.emas} />
                      <T style={{ fontSize: 10.5, fontWeight: '600', color: W.abuTua, marginLeft: 5 }}>
                        {t('instan_milikmu')}
                      </T>
                    </View>
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                      <Pressable
                        onPress={() => onSuka(cerita)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: cerita.suka ? '#FFE8EA' : '#F5F1E3',
                          borderRadius: 19,
                          paddingHorizontal: 10,
                          height: 38,
                          marginRight: 7,
                        }}
                      >
                        <MaterialIcons
                          name={cerita.suka ? 'favorite' : 'favorite-border'}
                          size={20}
                          color={cerita.suka ? W.merah : W.abuTua}
                        />
                        <T style={{ fontSize: 12, fontWeight: '700', color: cerita.suka ? W.merahTua : W.abuTua, marginLeft: 4 }}>
                          {String(cerita.jumlahSuka)}
                        </T>
                      </Pressable>
                      <View
                        style={{
                          flex: 1,
                          height: 38,
                          borderRadius: 19,
                          backgroundColor: '#F5F1E3',
                          flexDirection: 'row',
                          alignItems: 'center',
                          paddingLeft: 13,
                          paddingRight: 3,
                        }}
                      >
                        <TextInput
                          value={balas}
                          onChangeText={setBalas}
                          placeholder={t('instan_balas_placeholder', { nama: cerita.penulis.namaKarakter || cerita.penulis.nama })}
                          placeholderTextColor={W.abuTua}
                          style={{
                            flex: 1,
                            fontFamily: FONT.med,
                            fontSize: 12,
                            color: W.teks,
                            paddingVertical: 0,
                          }}
                          returnKeyType="send"
                          onSubmitEditing={kirimBalasan}
                          maxLength={500}
                        />
                        <Pressable
                          onPress={kirimBalasan}
                          disabled={balas.trim() === '' || mengirim}
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 16,
                            backgroundColor: balas.trim() === '' ? '#DDD8C8' : W.hijau,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <MaterialIcons name="send" size={16} color="#FFFFFF" />
                        </Pressable>
                      </View>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Aman>
    </View>
  );
};
