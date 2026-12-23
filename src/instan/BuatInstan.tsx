import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as ImagePicker from 'expo-image-picker';

import { FOTO_MAKANAN } from '../assets';
import { useApp } from '../context';
import { t } from '../i18n';
import { kenaliMakanan } from '../services/beranda';
import { siapkanBase64Foto } from '../services/foto';
import { hitungGiziItems, unggahInstan } from '../services/instan';
import { FONT, W, judul } from '../theme';
import type { CeritaInstan, Makanan } from '../types';
import { Aman, T } from '../ui';
import { persenMakro } from './utils';

interface BarisBahan {
  id: number;
  nama: string;
  gram: string;
}

const SheetSumber = () => {
  const { tutupPanel } = useApp();
  const baris = (ikon: 'photo-library' | 'photo-camera', teks: string, sumber: 'galeri' | 'kamera') => (
    <Pressable
      onPress={() => tutupPanel(sumber)}
      android_ripple={{ color: 'rgba(0,0,0,0.08)' }}
      style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 17 }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 14,
          backgroundColor: '#EEF5DA',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialIcons name={ikon} size={22} color={W.hijauTua} />
      </View>
      <T style={{ fontSize: 15, fontWeight: '600', color: W.teks, marginLeft: 14 }}>{teks}</T>
    </Pressable>
  );
  return (
    <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 12, paddingBottom: 24 }}>
      <View style={{ width: 42, height: 4, borderRadius: 2, backgroundColor: '#DEDCCF', alignSelf: 'center', marginBottom: 8 }} />
      {baris('photo-library', t('galeri'), 'galeri')}
      {baris('photo-camera', t('kamera'), 'kamera')}
    </View>
  );
};

export const BuatInstan = ({
  makanan,
  statusGizi,
  onBatal,
  onSelesai,
}: {
  makanan: Makanan[];
  statusGizi: string | null | undefined;
  onBatal: () => void;
  onSelesai: (cerita: CeritaInstan) => void;
}) => {
  const { bukaPanel, showSnack } = useApp();
  const { height: tinggiLayar } = useWindowDimensions();
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [baris, setBaris] = useState<BarisBahan[]>([]);
  const [menganalisis, setMenganalisis] = useState(false);
  const [bukanMakanan, setBukanMakanan] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [manual, setManual] = useState(false);
  const [cari, setCari] = useState('');
  const [mengunggah, setMengunggah] = useState(false);
  const seq = useRef(0);

  const statusRekomendasi =
    statusGizi === 'kurus' || statusGizi === 'normal' || statusGizi === 'berlebih' || statusGizi === 'obesitas'
      ? statusGizi
      : null;

  const siap = baris
    .map((b) => ({ nama: b.nama.trim(), gram: parseInt(b.gram, 10) || 0 }))
    .filter((b) => b.nama !== '' && b.gram > 0);

  const hitung = useMemo(() => hitungGiziItems(siap, makanan), [baris, makanan]);
  const persen = persenMakro(hitung.gizi);

  const analisis = async (b64: string) => {
    setMenganalisis(true);
    setBukanMakanan(false);
    setGalat(null);
    const [items, error] = await kenaliMakanan(b64);
    setMenganalisis(false);
    if (error != null) {
      setGalat(error);
      setManual(true);
      return;
    }
    if (items == null || items.length === 0) {
      setBaris([]);
      setBukanMakanan(true);
      return;
    }
    setBaris(items.map((i) => ({ id: ++seq.current, nama: i.nama, gram: String(i.gram) })));
  };

  const ambilFoto = async (sumber: 'galeri' | 'kamera') => {
    try {
      if (sumber === 'kamera') {
        const izin = await ImagePicker.requestCameraPermissionsAsync();
        if (!izin.granted) return showSnack(t('foto_gagal'));
      } else {
        const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!izin.granted) return showSnack(t('foto_gagal'));
      }
      const res =
        sumber === 'kamera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8, base64: false })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, base64: false });
      if (res.canceled || !res.assets?.[0]) return;
      const aset = res.assets[0];
      const b64 = await siapkanBase64Foto(aset.uri, aset.width, aset.height, 900, 0.6);
      if (b64 == null) return showSnack(t('foto_gagal'));
      setFotoUri(aset.uri);
      setBase64(b64);
      setBaris([]);
      setBukanMakanan(false);
      setGalat(null);
      setManual(false);
      setCari('');
      await analisis(b64);
    } catch {
      showSnack(t('foto_gagal'));
    }
  };

  const pilihSumber = async () => {
    const sumber = await bukaPanel<'galeri' | 'kamera'>(<SheetSumber />);
    if (sumber === 'galeri' || sumber === 'kamera') await ambilFoto(sumber);
  };

  const tambahBahan = (m: Makanan) => {
    if (baris.some((b) => b.nama.toLowerCase() === m.namaId.toLowerCase())) {
      setManual(false);
      setCari('');
      return;
    }
    setBaris((bs) => [...bs, { id: ++seq.current, nama: m.namaId, gram: '100' }]);
    setCari('');
    setManual(false);
  };

  const hasilCari = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (q === '') return [];
    return makanan
      .filter((m) => m.namaId.toLowerCase().includes(q) || m.namaEn.toLowerCase().includes(q))
      .slice(0, 6);
  }, [cari, makanan]);

  const kirim = async () => {
    if (fotoUri == null) return showSnack(t('instan_pilih_foto_dulu'));
    if (siap.length === 0) return showSnack(t('instan_cuma_makanan'));
    if (mengunggah) return;
    setMengunggah(true);
    try {
      const cerita = await unggahInstan({
        fotoUri,
        base64,
        caption: caption.trim(),
        items: siap,
      });
      showSnack(t('instan_terkirim'));
      onSelesai(cerita);
    } catch (e: any) {
      showSnack(String(e?.message ?? t('instan_gagal_unggah')));
    } finally {
      setMengunggah(false);
    }
  };

  const tinggiFoto = Math.min(tinggiLayar * 0.4, 390);

  return (
    <Aman style={{ backgroundColor: W.krem }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 4, paddingBottom: 6 }}>
          <Pressable
            onPress={onBatal}
            hitSlop={8}
            style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}
          >
            <MaterialIcons name="arrow-back" size={25} color={W.teks} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 4 }}>
            <T style={judul(25, W.teks)}>{t('instan_buat')}</T>
            <T style={{ fontSize: 10.5, color: W.abuTua, fontWeight: '600', marginTop: -2 }}>{t('instan_buat_sub')}</T>
          </View>
          <Pressable
            onPress={kirim}
            disabled={mengunggah || menganalisis || fotoUri == null || siap.length === 0}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: W.hijau,
              borderRadius: 19,
              paddingHorizontal: 14,
              height: 38,
              opacity: mengunggah || menganalisis || fotoUri == null || siap.length === 0 ? 0.45 : pressed ? 0.8 : 1,
            })}
          >
            {mengunggah ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <MaterialIcons name="send" size={15} color="#FFFFFF" style={{ marginRight: 5 }} />
            )}
            <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12.5 }}>{t('instan_unggah')}</T>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 36 }} keyboardShouldPersistTaps="handled">
          {/* Area foto */}
          <View
            style={{
              height: tinggiFoto,
              borderRadius: 26,
              backgroundColor: '#EFEBD9',
              overflow: 'hidden',
              borderWidth: 2,
              borderColor: fotoUri ? 'transparent' : '#DCD6BF',
            }}
          >
            {fotoUri ? (
              <>
                <Image source={{ uri: fotoUri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                <LinearGradientOverlay />
                <Pressable
                  onPress={pilihSumber}
                  style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: 'rgba(17,17,17,0.62)',
                    borderRadius: 17,
                    paddingHorizontal: 11,
                    height: 34,
                  }}
                >
                  <MaterialIcons name="photo-camera" size={16} color="#FFFFFF" />
                  <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 11.5, marginLeft: 5 }}>{t('instan_ganti_foto')}</T>
                </Pressable>
                {menganalisis ? (
                  <View
                    style={{
                      ...StyleSheetAbsoluteFill,
                      backgroundColor: 'rgba(17,17,17,0.56)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: 26,
                    }}
                  >
                    <View style={{ backgroundColor: '#FFFDF5', borderRadius: 22, paddingHorizontal: 20, paddingVertical: 16, alignItems: 'center' }}>
                      <ActivityIndicator size="large" color={W.hijauTua} />
                      <T style={{ fontWeight: '700', fontSize: 13, color: W.teks, marginTop: 10, textAlign: 'center' }}>
                        {t('kenali_loading')}
                      </T>
                      <T style={{ fontSize: 10.5, color: W.abuTua, fontWeight: '600', marginTop: 3, textAlign: 'center' }}>
                        {t('instan_analisis_sub')}
                      </T>
                    </View>
                  </View>
                ) : null}
              </>
            ) : (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26 }}>
                <View
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 26,
                    backgroundColor: '#FFFFFF',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transform: [{ rotate: '-4deg' }],
                    borderWidth: 2,
                    borderColor: W.hijau,
                  }}
                >
                  <MaterialIcons name="add-a-photo" size={33} color={W.hijauTua} />
                </View>
                <T style={{ ...judul(23, W.teks), marginTop: 16, textAlign: 'center' }}>{t('instan_pilih_foto')}</T>
                <T style={{ fontSize: 11.5, color: W.abuTua, fontWeight: '600', textAlign: 'center', marginTop: 5, lineHeight: 16 }}>
                  {t('instan_pilih_foto_sub')}
                </T>
                <View style={{ flexDirection: 'row', marginTop: 18 }}>
                  <Pressable
                    onPress={() => ambilFoto('galeri')}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: W.hijau,
                      borderRadius: 19,
                      paddingHorizontal: 15,
                      height: 40,
                      marginRight: 9,
                    }}
                  >
                    <MaterialIcons name="photo-library" size={17} color="#FFFFFF" />
                    <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12.5, marginLeft: 6 }}>{t('galeri')}</T>
                  </Pressable>
                  <Pressable
                    onPress={() => ambilFoto('kamera')}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#FFFFFF',
                      borderRadius: 19,
                      paddingHorizontal: 15,
                      height: 40,
                      borderWidth: 1.5,
                      borderColor: W.hijau,
                    }}
                  >
                    <MaterialIcons name="photo-camera" size={17} color={W.hijauTua} />
                    <T style={{ color: W.hijauTua, fontWeight: '700', fontSize: 12.5, marginLeft: 6 }}>{t('kamera')}</T>
                  </Pressable>
                </View>
              </View>
            )}
          </View>

          {/* Bukan makanan / gagal analisis */}
          {bukanMakanan ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#FFE8EA',
                borderRadius: 18,
                padding: 13,
                marginTop: 12,
                borderWidth: 1,
                borderColor: 'rgba(242,68,74,0.24)',
              }}
            >
              <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                <MaterialIcons name="no-food" size={22} color={W.merah} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <T style={{ fontSize: 12.5, fontWeight: '700', color: W.merahTua }}>{t('instan_bukan_judul')}</T>
                <T style={{ fontSize: 10.5, fontWeight: '600', color: W.merahTua, lineHeight: 15, marginTop: 2 }}>
                  {t('instan_bukan_makanan')}
                </T>
              </View>
              <Pressable
                onPress={pilihSumber}
                style={{ backgroundColor: W.merah, borderRadius: 15, paddingHorizontal: 11, height: 32, justifyContent: 'center' }}
              >
                <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 11 }}>{t('instan_ganti_foto')}</T>
              </Pressable>
            </View>
          ) : null}

          {galat != null && !menganalisis ? (
            <View style={{ backgroundColor: '#FFF3D6', borderRadius: 18, padding: 13, marginTop: 12, borderWidth: 1, borderColor: '#F0D38B' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MaterialIcons name="cloud-off" size={20} color="#946200" />
                <T style={{ fontSize: 12.5, fontWeight: '700', color: '#6B4700', marginLeft: 7 }}>{t('instan_analisis_gagal')}</T>
              </View>
              <T style={{ fontSize: 10.5, fontWeight: '600', color: '#7A5A19', lineHeight: 15, marginTop: 4 }}>{galat}</T>
              <View style={{ flexDirection: 'row', marginTop: 9 }}>
                <Pressable
                  onPress={() => base64 != null && analisis(base64)}
                  style={{ backgroundColor: '#FFFFFF', borderRadius: 15, paddingHorizontal: 12, height: 32, justifyContent: 'center', marginRight: 7 }}
                >
                  <T style={{ color: '#6B4700', fontWeight: '700', fontSize: 11 }}>{t('instan_coba_lagi')}</T>
                </Pressable>
                <Pressable
                  onPress={() => setManual(true)}
                  style={{ backgroundColor: W.hijau, borderRadius: 15, paddingHorizontal: 12, height: 32, justifyContent: 'center' }}
                >
                  <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 11 }}>{t('instan_isi_manual')}</T>
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* Daftar bahan */}
          {baris.length > 0 || manual ? (
            <View style={{ backgroundColor: '#FFFFFF', borderRadius: 22, padding: 14, marginTop: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 28, height: 28, borderRadius: 10, backgroundColor: '#EEF5DA', alignItems: 'center', justifyContent: 'center' }}>
                  <MaterialIcons name="restaurant" size={16} color={W.hijauTua} />
                </View>
                <T style={{ flex: 1, fontWeight: '700', fontSize: 13, color: W.teks, marginLeft: 8 }}>{t('instan_bahan_dikenali')}</T>
                <Pressable
                  onPress={() => {
                    setManual((m) => !m);
                    setCari('');
                  }}
                  style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}
                >
                  <MaterialIcons name="add" size={16} color={W.hijauTua} />
                  <T style={{ fontWeight: '700', fontSize: 11, color: W.hijauTua }}>{t('instan_tambah_bahan')}</T>
                </Pressable>
              </View>

              {baris.length === 0 && !manual ? (
                <T style={{ fontSize: 11, color: W.abuTua, fontWeight: '600', marginTop: 8 }}>{t('instan_cuma_makanan')}</T>
              ) : null}

              {baris.map((b) => (
                <View
                  key={b.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#F7F5EC',
                    borderRadius: 14,
                    paddingLeft: 11,
                    paddingRight: 5,
                    paddingVertical: 6,
                    marginTop: 8,
                  }}
                >
                  <T style={{ flex: 1, fontSize: 12.5, fontWeight: '700', color: W.teks }} numberOfLines={1}>
                    {b.nama}
                  </T>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#FFFFFF',
                      borderRadius: 10,
                      paddingHorizontal: 8,
                      height: 30,
                      width: 84,
                    }}
                  >
                    <TextInput
                      value={b.gram}
                      onChangeText={(v) =>
                        setBaris((bs) =>
                          bs.map((x) => (x.id === b.id ? { ...x, gram: v.replace(/[^0-9]/g, '').slice(0, 4) } : x)),
                        )
                      }
                      keyboardType="number-pad"
                      style={{ flex: 1, fontFamily: FONT.bold, fontSize: 12.5, color: W.teks, padding: 0, textAlign: 'right' }}
                    />
                    <T style={{ fontSize: 10, fontWeight: '600', color: W.abuTua, marginLeft: 3 }}>gr</T>
                  </View>
                  <Pressable
                    onPress={() => setBaris((bs) => bs.filter((x) => x.id !== b.id))}
                    hitSlop={7}
                    style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center', marginLeft: 2 }}
                  >
                    <MaterialIcons name="close" size={17} color={W.abuTua} />
                  </Pressable>
                </View>
              ))}

              {manual ? (
                <View style={{ marginTop: 10 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#F5F1E3',
                      borderRadius: 13,
                      paddingHorizontal: 11,
                      height: 38,
                    }}
                  >
                    <MaterialIcons name="search" size={18} color={W.abuTua} />
                    <TextInput
                      value={cari}
                      onChangeText={setCari}
                      placeholder={t('instan_cari_bahan')}
                      placeholderTextColor={W.abuTua}
                      autoFocus
                      style={{ flex: 1, fontFamily: FONT.med, fontSize: 12, color: W.teks, marginLeft: 7, paddingVertical: 0 }}
                    />
                  </View>
                  {hasilCari.map((m) => (
                    <Pressable
                      key={m.id}
                      onPress={() => tambahBahan(m)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 7,
                        paddingHorizontal: 3,
                        borderBottomWidth: 1,
                        borderBottomColor: '#F0EDE1',
                      }}
                    >
                      {FOTO_MAKANAN[m.foto] ? (
                        <Image source={FOTO_MAKANAN[m.foto]} style={{ width: 32, height: 32, borderRadius: 10 }} />
                      ) : null}
                      <View style={{ flex: 1, marginLeft: 9 }}>
                        <T style={{ fontSize: 12, fontWeight: '700', color: W.teks }}>{m.namaId}</T>
                        <T style={{ fontSize: 9.5, fontWeight: '600', color: W.abuTua }}>{`${Math.round(m.kalori)} ${t('kkal')}/100g`}</T>
                      </View>
                      <MaterialIcons name="add-circle-outline" size={22} color={W.hijauTua} />
                    </Pressable>
                  ))}
                  {cari.trim() !== '' && hasilCari.length === 0 ? (
                    <T style={{ fontSize: 11, color: W.abuTua, fontWeight: '600', textAlign: 'center', paddingVertical: 10 }}>
                      {t('instan_bahan_tidak_ada')}
                    </T>
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Perkiraan gizi */}
          {hitung.items.length > 0 ? (
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 22,
                padding: 14,
                marginTop: 10,
                borderWidth: 1.5,
                borderColor: 'rgba(139,174,54,0.28)',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                <View style={{ flex: 1 }}>
                  <T style={{ fontSize: 11, fontWeight: '700', color: W.abuTua }}>{t('instan_perkiraan')}</T>
                  <T style={{ fontSize: 10, fontWeight: '600', color: W.abuTua, marginTop: 2 }}>
                    {t('instan_otomatis_dari_bahan')}
                  </T>
                </View>
                <T style={judul(28, W.hijauTua)}>{String(hitung.gizi.kalori)}</T>
                <T style={{ fontSize: 11, fontWeight: '700', color: W.hijauTua, marginBottom: 5, marginLeft: 3 }}>{t('kkal')}</T>
              </View>
              <View style={{ height: 6, borderRadius: 3, overflow: 'hidden', flexDirection: 'row', backgroundColor: '#ECE7D7', marginTop: 9 }}>
                <View style={{ flex: persen.karbo, backgroundColor: W.emas }} />
                <View style={{ flex: persen.lemak, backgroundColor: W.hijau }} />
                <View style={{ flex: persen.protein, backgroundColor: W.biru }} />
              </View>
              <View style={{ flexDirection: 'row', marginTop: 7 }}>
                {[
                  { label: t('protein'), nilai: hitung.gizi.protein, warna: W.biru },
                  { label: t('lemak'), nilai: hitung.gizi.lemak, warna: W.hijau },
                  { label: t('karbo'), nilai: hitung.gizi.karbo, warna: '#B49000' },
                ].map((m) => (
                  <View key={m.label} style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: m.warna }} />
                    <T style={{ fontSize: 10, fontWeight: '600', color: W.abuTua, marginLeft: 4 }}>
                      {`${m.label} ${Math.round(m.nilai)}g`}
                    </T>
                  </View>
                ))}
              </View>
              {statusRekomendasi != null ? (
                <T style={{ fontSize: 10, fontWeight: '600', color: W.hijauTua, marginTop: 7, lineHeight: 14 }}>
                  {t(`instan_tip_${statusRekomendasi}`)}
                </T>
              ) : null}
            </View>
          ) : null}

          {/* Caption */}
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 22, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 8, marginTop: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <T style={{ fontWeight: '700', fontSize: 12.5, color: W.teks }}>{t('instan_caption')}</T>
              <View style={{ flex: 1 }} />
              <T style={{ fontSize: 10, fontWeight: '600', color: W.abuTua }}>{`${caption.length}/180`}</T>
            </View>
            <TextInput
              value={caption}
              onChangeText={(v) => setCaption(v.slice(0, 180))}
              placeholder={t('instan_caption_ph')}
              placeholderTextColor={W.abuTua}
              multiline
              maxLength={180}
              style={{
                fontFamily: FONT.med,
                fontSize: 12.5,
                color: W.teks,
                lineHeight: 18,
                paddingVertical: 7,
                minHeight: 46,
                textAlignVertical: 'top',
              }}
            />
          </View>

          <T style={{ fontSize: 10, color: W.abuTua, fontWeight: '600', textAlign: 'center', marginTop: 12, lineHeight: 14.5 }}>
            {t('instan_hanya_makanan_info')}
          </T>
        </ScrollView>
      </KeyboardAvoidingView>
    </Aman>
  );
};

const StyleSheetAbsoluteFill = {
  position: 'absolute' as const,
  left: 0,
  right: 0,
  top: 0,
  bottom: 0,
};

// Gradasi halus di bawah foto supaya tetap kontras
const LinearGradientOverlay = () => (
  <View
    pointerEvents="none"
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: 90,
      backgroundColor: 'rgba(0,0,0,0.12)',
    }}
  />
);
