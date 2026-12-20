import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { useApp } from '../context';
import { pilihTeks, t } from '../i18n';
import { ambilPesan, kirimPesan } from '../services/instan';
import { FONT, W } from '../theme';
import type { ObrolanRingkas, PenggunaSosial, PesanObrolan } from '../types';
import { T } from '../ui';
import { inisialNama, jamMenit, waktuRelatif, warnaAvatar } from './utils';

const Avatar = ({ pengguna, ukuran = 46 }: { pengguna: PenggunaSosial; ukuran?: number }) => {
  const warna = warnaAvatar(pengguna.id);
  return (
    <View
      style={{
        width: ukuran,
        height: ukuran,
        borderRadius: ukuran / 2,
        backgroundColor: warna.latar,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T style={{ fontFamily: FONT.bold, fontSize: ukuran * 0.34, color: warna.teks }}>
        {inisialNama(pengguna.nama, pengguna.namaKarakter)}
      </T>
    </View>
  );
};

export const DaftarObrolan = ({
  obrolan,
  onBuka,
  onCariTeman,
}: {
  obrolan: ObrolanRingkas[];
  onBuka: (teman: PenggunaSosial) => void;
  onCariTeman: () => void;
}) => {
  if (obrolan.length === 0) {
    return (
      <View style={{ alignItems: 'center', paddingHorizontal: 30, paddingTop: 26 }}>
        <View
          style={{
            width: 76,
            height: 76,
            borderRadius: 28,
            backgroundColor: '#FFFFFF',
            borderWidth: 2,
            borderColor: W.hijau,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ rotate: '-4deg' }],
          }}
        >
          <MaterialIcons name="forum" size={34} color={W.hijauTua} />
        </View>
        <T style={{ fontWeight: '700', fontSize: 15, color: W.teks, marginTop: 14, textAlign: 'center' }}>
          {t('obrolan_kosong_judul')}
        </T>
        <T style={{ fontSize: 11.5, fontWeight: '600', color: W.abuTua, textAlign: 'center', marginTop: 5, lineHeight: 16.5 }}>
          {t('obrolan_kosong_sub')}
        </T>
        <Pressable
          onPress={onCariTeman}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: W.hijau,
            borderRadius: 19,
            paddingHorizontal: 15,
            height: 40,
            marginTop: 14,
          }}
        >
          <MaterialIcons name="person-add-alt-1" size={17} color="#FFFFFF" />
          <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12.5, marginLeft: 6 }}>{t('instan_cari_teman')}</T>
        </Pressable>
      </View>
    );
  }
  return (
    <View style={{ paddingHorizontal: 14 }}>
      {obrolan.map((o, i) => {
        const av = warnaAvatar(o.teman.id);
        return (
          <Pressable
            key={o.teman.id}
            onPress={() => onBuka(o.teman)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: pressed ? '#F0EBD9' : '#FFFFFF',
              borderRadius: 20,
              paddingHorizontal: 11,
              paddingVertical: 10,
              marginTop: i === 0 ? 0 : 8,
              borderWidth: 1,
              borderColor: 'rgba(17,17,17,0.05)',
            })}
          >
            <View>
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                <Avatar pengguna={o.teman} ukuran={44} />
              </View>
              <View
                style={{
                  position: 'absolute',
                  right: -1,
                  bottom: -1,
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: W.hijau,
                  borderWidth: 2,
                  borderColor: '#FFFFFF',
                }}
              />
            </View>
            <View style={{ flex: 1, marginLeft: 11 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <T style={{ flex: 1, fontWeight: '700', fontSize: 13.5, color: W.teks }} numberOfLines={1}>
                  {o.teman.namaKarakter || o.teman.nama}
                </T>
                <T style={{ fontSize: 10, fontWeight: '600', color: W.abuTua, marginLeft: 8 }}>
                  {waktuRelatif(o.waktu)}
                </T>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <T
                  style={{
                    flex: 1,
                    fontSize: 11.5,
                    fontWeight: o.belumDibaca > 0 ? '700' : '500',
                    color: o.belumDibaca > 0 ? W.teks : W.abuTua,
                  }}
                  numberOfLines={1}
                >
                  {o.pesanTerakhir || t('obrolan_belum_ada_pesan')}
                </T>
                {o.belumDibaca > 0 ? (
                  <View
                    style={{
                      minWidth: 19,
                      height: 19,
                      borderRadius: 10,
                      paddingHorizontal: 5,
                      backgroundColor: W.merah,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginLeft: 7,
                    }}
                  >
                    <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 10 }}>{String(o.belumDibaca)}</T>
                  </View>
                ) : null}
              </View>
            </View>
            <MaterialIcons name="chevron-right" size={22} color="#D4D0C0" style={{ marginLeft: 4 }} />
          </Pressable>
        );
      })}
    </View>
  );
};

const kunciHari = (iso: string): string => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const labelHari = (iso: string): string => {
  const d = new Date(iso);
  const now = new Date();
  if (kunciHari(iso) === kunciHari(now.toISOString())) return pilihTeks('Hari ini', 'Today');
  const kemarin = new Date();
  kemarin.setDate(now.getDate() - 1);
  if (kunciHari(iso) === kunciHari(kemarin.toISOString())) return pilihTeks('Kemarin', 'Yesterday');
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
};

export const RuangObrolan = ({
  teman,
  onKembali,
}: {
  teman: PenggunaSosial;
  onKembali: () => void;
}) => {
  const { showSnack } = useApp();
  const [pesan, setPesan] = useState<PesanObrolan[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [teks, setTeks] = useState('');
  const [mengirim, setMengirim] = useState(false);
  const scroll = useRef<ScrollView | null>(null);
  const jumlahRef = useRef(0);

  const muat = useCallback(
    async (awal: boolean) => {
      try {
        const hasil = await ambilPesan(teman.id);
        setPesan(hasil);
        setGalat(null);
        if (awal) setMemuat(false);
      } catch (e: any) {
        if (awal) {
          setGalat(String(e?.message ?? t('obrolan_gagal_muat')));
          setMemuat(false);
        }
      }
    },
    [teman.id],
  );

  useEffect(() => {
    setMemuat(true);
    setGalat(null);
    muat(true);
    const timer = setInterval(() => {
      muat(false);
    }, 4000);
    return () => clearInterval(timer);
  }, [muat]);

  useEffect(() => {
    if (pesan.length === 0) {
      jumlahRef.current = 0;
      return;
    }
    if (pesan.length !== jumlahRef.current) {
      jumlahRef.current = pesan.length;
      const timer = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
      return () => clearTimeout(timer);
    }
  }, [pesan.length]);

  const kirim = async () => {
    const isi = teks.trim();
    if (isi === '' || mengirim) return;
    setMengirim(true);
    try {
      const baru = await kirimPesan(teman.id, isi);
      setPesan((prev) => (prev.some((p) => String(p.id) === String(baru.id)) ? prev : [...prev, baru]));
      setTeks('');
    } catch (e: any) {
      showSnack(String(e?.message ?? t('obrolan_gagal_kirim')));
    } finally {
      setMengirim(false);
    }
  };

  const av = warnaAvatar(teman.id);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#F7F4E8' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 10,
          paddingTop: 4,
          paddingBottom: 9,
          backgroundColor: W.krem,
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(17,17,17,0.06)',
        }}
      >
        <Pressable onPress={onKembali} hitSlop={8} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name="arrow-back" size={25} color={W.teks} />
        </Pressable>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: av.latar, alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontFamily: FONT.bold, fontSize: 13, color: av.teks }}>
            {inisialNama(teman.nama, teman.namaKarakter)}
          </T>
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <T style={{ fontWeight: '700', fontSize: 14.5, color: W.teks }} numberOfLines={1}>
            {teman.namaKarakter || teman.nama}
          </T>
          <T style={{ fontSize: 10, fontWeight: '600', color: W.hijauTua, marginTop: 1 }}>{`@${teman.namaKarakter || teman.nama}`}</T>
        </View>
        <View style={{ backgroundColor: '#EEF5DA', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4, flexDirection: 'row', alignItems: 'center' }}>
          <MaterialIcons name="restaurant" size={13} color={W.hijauTua} />
          <T style={{ fontSize: 9.5, fontWeight: '700', color: W.hijauTua, marginLeft: 4 }}>{t('obrolan_teman')}</T>
        </View>
      </View>

      {/* Isi pesan */}
      {memuat ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={W.hijauTua} />
        </View>
      ) : galat != null ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 }}>
          <MaterialIcons name="cloud-off" size={46} color={W.hijau} />
          <T style={{ fontSize: 12.5, fontWeight: '600', textAlign: 'center', marginTop: 10, color: W.teks }}>{galat}</T>
          <Pressable
            onPress={() => {
              setGalat(null);
              setMemuat(true);
              muat(true);
            }}
            style={{ backgroundColor: W.hijau, borderRadius: 18, paddingHorizontal: 16, height: 38, justifyContent: 'center', marginTop: 12 }}
          >
            <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12.5 }}>{t('coba_lagi')}</T>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 16 }}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            if (pesan.length > 0) scroll.current?.scrollToEnd({ animated: false });
          }}
        >
          {pesan.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 34, paddingHorizontal: 20 }}>
              <View style={{ width: 64, height: 64, borderRadius: 24, backgroundColor: av.latar, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-4deg' }] }}>
                <T style={{ fontFamily: FONT.bold, fontSize: 22, color: av.teks }}>{inisialNama(teman.nama, teman.namaKarakter)}</T>
              </View>
              <T style={{ fontSize: 14, fontWeight: '700', color: W.teks, marginTop: 13, textAlign: 'center' }}>
                {t('obrolan_mulai_judul', { nama: teman.namaKarakter || teman.nama })}
              </T>
              <T style={{ fontSize: 11.5, fontWeight: '600', color: W.abuTua, textAlign: 'center', lineHeight: 16.5, marginTop: 5 }}>
                {t('obrolan_mulai_sub')}
              </T>
            </View>
          ) : (
            pesan.map((p, i) => {
              const hari = kunciHari(p.waktu);
              const sebelumnya = i > 0 ? kunciHari(pesan[i - 1].waktu) : null;
              const tampilHari = hari !== sebelumnya;
              return (
                <View key={String(p.id)}>
                  {tampilHari ? (
                    <View style={{ alignItems: 'center', marginVertical: 10 }}>
                      <View style={{ backgroundColor: '#E9E4D3', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 }}>
                        <T style={{ fontSize: 9.5, fontWeight: '700', color: W.abuTua }}>{labelHari(p.waktu)}</T>
                      </View>
                    </View>
                  ) : null}
                  <View style={{ alignItems: p.dariSaya ? 'flex-end' : 'flex-start', marginTop: i === 0 || tampilHari ? 0 : 5 }}>
                    <View
                      style={{
                        maxWidth: '82%',
                        backgroundColor: p.dariSaya ? W.hijau : '#FFFFFF',
                        borderRadius: 18,
                        borderBottomRightRadius: p.dariSaya ? 5 : 18,
                        borderBottomLeftRadius: p.dariSaya ? 18 : 5,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderWidth: p.dariSaya ? 0 : 1,
                        borderColor: '#ECE8D8',
                        shadowColor: '#000000',
                        shadowOpacity: p.dariSaya ? 0 : 0.05,
                        shadowRadius: 4,
                        shadowOffset: { width: 0, height: 2 },
                        elevation: p.dariSaya ? 0 : 1,
                      }}
                    >
                      {p.instanId != null ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                          <MaterialIcons name="auto-awesome" size={12} color={p.dariSaya ? '#FFE600' : W.emas} />
                          <T style={{ fontSize: 9.5, fontWeight: '700', color: p.dariSaya ? '#FFE600' : W.emas, marginLeft: 4 }}>
                            {t('obrolan_membalas_instan')}
                          </T>
                        </View>
                      ) : null}
                      <T style={{ fontSize: 13, lineHeight: 18.5, fontWeight: '500', color: p.dariSaya ? '#FFFFFF' : W.teks }}>
                        {p.isi}
                      </T>
                    </View>
                    <T style={{ fontSize: 9, fontWeight: '600', color: W.abuTua, marginTop: 2.5, marginHorizontal: 4 }}>
                      {jamMenit(p.waktu)}
                    </T>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Kolom kirim */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          paddingHorizontal: 12,
          paddingTop: 8,
          paddingBottom: 10,
          backgroundColor: W.krem,
          borderTopWidth: 1,
          borderTopColor: 'rgba(17,17,17,0.06)',
        }}
      >
        <View
          style={{
            flex: 1,
            minHeight: 42,
            maxHeight: 112,
            borderRadius: 21,
            backgroundColor: '#FFFFFF',
            borderWidth: 1.5,
            borderColor: '#E7E2D2',
            paddingHorizontal: 14,
            paddingVertical: 9,
            justifyContent: 'center',
          }}
        >
          <TextInput
            value={teks}
            onChangeText={setTeks}
            placeholder={t('obrolan_kirim_ph', { nama: teman.namaKarakter || teman.nama })}
            placeholderTextColor={W.abuTua}
            multiline
            maxLength={500}
            style={{
              fontFamily: FONT.med,
              fontSize: 13,
              lineHeight: 18,
              color: W.teks,
              padding: 0,
              maxHeight: 90,
            }}
          />
        </View>
        <Pressable
          onPress={kirim}
          disabled={teks.trim() === '' || mengirim}
          style={{
            width: 42,
            height: 42,
            borderRadius: 21,
            backgroundColor: teks.trim() === '' ? '#D9D5C5' : W.hijau,
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: 8,
          }}
        >
          {mengirim ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <MaterialIcons name="send" size={19} color="#FFFFFF" />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
};
