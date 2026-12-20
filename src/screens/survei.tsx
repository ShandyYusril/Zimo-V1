import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Video, ResizeMode } from 'expo-av';

import { GAMBAR, VIDEO_TELUR } from '../assets';
import { useApp } from '../context';
import { t } from '../i18n';
import { jawabanAwal, riwayatSurvei, simpanSurvei } from '../services/survei';
import { FONT, W, statusColor } from '../theme';
import type { HasilSurvei, JawabanSurvei, SurveiModel } from '../types';
import { Aman, BouncyTap, Input, T, TombolLanjut } from '../ui';
import { BarSurvei, KartuPerkembangan, RodaAngka, SkalaImt } from '../widgets';

// ---------- Salam ----------
export const SalamScreen = () => {
  const { go } = useApp();
  const slide = useRef(new Animated.Value(0)).current;
  const naik = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(slide, { toValue: 1, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(naik, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(naik, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [slide, naik]);

  const translateY = naik.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  return (
    <Aman>
      <View style={{ flex: 1, padding: 24 }}>
        <View style={{ height: 24 }} />
        <Animated.View
          style={{
            opacity: slide,
            transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }],
            paddingHorizontal: 18,
            paddingVertical: 12,
            backgroundColor: W.krem,
            borderRadius: 18,
            borderWidth: 2,
            borderColor: W.hijauTua,
          }}
        >
          <T style={{ color: W.hijauTua, fontSize: 19, fontWeight: '700', textAlign: 'center' }}>{t('salam')}</T>
        </Animated.View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.Image source={GAMBAR.zimo_normal} style={{ height: 300, transform: [{ translateY }] }} resizeMode="contain" />
        </View>
        <TombolLanjut onTap={() => go('survei')} />
        <View style={{ height: 12 }} />
      </View>
    </Aman>
  );
};

// ---------- Survei ----------
const NAMA_ACAK = ['Zimo', 'Mimo', 'Bubu', 'Nana', 'Kiko', 'Momo', 'Pipi', 'Lulu', 'Kuki', 'Bobo'];

type Opsi = [nilai: string, teks: string, depan?: React.ReactNode];

const JudulLangkah = ({ kunci }: { kunci: string }) => (
  <View style={{ paddingHorizontal: 32, paddingTop: 28 }}>
    <T style={{ fontSize: 27, fontWeight: '700', lineHeight: 35, textAlign: 'center' }}>{t(kunci)}</T>
  </View>
);

const DaftarPilihan = ({
  kunci,
  opsi,
  terpilih,
  onPilih,
}: {
  kunci: string;
  opsi: Opsi[];
  terpilih: string;
  onPilih: (v: string) => void;
}) => (
  <View style={{ flex: 1, justifyContent: 'center' }}>
    <View style={{ paddingHorizontal: 32 }}>
      <T style={{ fontSize: 27, fontWeight: '700', lineHeight: 35, textAlign: 'center' }}>{t(kunci)}</T>
    </View>
    <View style={{ height: 20 }} />
    <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 48, paddingVertical: 4 }} showsVerticalScrollIndicator={false}>
      {opsi.map(([nilai, teks, depan]) => (
        <View key={nilai} style={{ marginBottom: 14 }}>
          <PilihanOpsi teks={teks} dipilih={terpilih === nilai} depan={depan} onTap={() => onPilih(nilai)} />
        </View>
      ))}
    </ScrollView>
  </View>
);

const PilihanOpsi = ({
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

const BarAktivitas = ({ warna, terisi }: { warna: string; terisi: number }) => (
  <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
    {[1, 2, 3].map((n) => (
      <View
        key={n}
        style={{
          width: 7,
          height: 8 + n * 6,
          marginRight: 2,
          backgroundColor: n <= terisi ? warna : '#FFFFFF',
          borderRadius: 2,
        }}
      />
    ))}
  </View>
);

const Wajah = ({ rambut }: { rambut: string }) => (
  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFE0CC', alignItems: 'center', justifyContent: 'center' }}>
    <MaterialIcons name="person" size={22} color={rambut} />
  </View>
);

const FREKUENSI: [string, string][] = [
  ['setiap', 'setiap_hari'],
  ['3x', 'tiga_x'],
  ['seminggu', 'seminggu_sekali'],
  ['sebulan', 'sebulan_sekali'],
];

export const SurveiScreen = ({ sebelumnya }: { sebelumnya?: SurveiModel }) => {
  const { go, pop, canPop, showSnack } = useApp();
  const jawaban = useRef<JawabanSurvei>(jawabanAwal()).current;
  const [nama, setNama] = useState('');
  const [alergi, setAlergi] = useState('');
  const [i, setI] = useState(0);
  const [loading, setLoading] = useState(false);
  const [versi, setVersi] = useState(0); // memaksa render ulang setelah jawaban berubah

  const langkahList = useMemo(
    () => [
      ...(sebelumnya == null ? ['nama'] : []),
      'usia',
      'gender',
      'tinggi',
      'berat',
      'aktivitas',
      'alergi',
      'kesemutan',
      'kulit',
      'sayur',
      'minuman',
    ],
    [sebelumnya],
  );

  useEffect(() => {
    if (sebelumnya == null) return;
    const s = sebelumnya;
    jawaban.usia = s.usia;
    jawaban.gender = s.gender;
    jawaban.tinggi = s.tinggi;
    jawaban.berat = Math.round(s.berat);
    jawaban.aktivitas = s.aktivitas;
    jawaban.alergi = s.alergi;
    jawaban.kesemutan = s.kesemutan;
    jawaban.kulitKering = s.kulitKering;
    jawaban.sayur = s.sayur;
    jawaban.minuman = s.minuman;
    setAlergi(s.alergi);
  }, [sebelumnya]);

  const ubah = (fn: (j: JawabanSurvei) => void) => {
    fn(jawaban);
    setVersi((v) => v + 1);
  };

  const langkah = langkahList[i];

  const kembali = () => {
    if (i === 0) {
      if (canPop()) pop();
    } else setI((n) => n - 1);
  };

  const lanjut = async () => {
    if (langkah === 'nama') {
      if (nama.trim().length === 0) return showSnack(t('nama_karakter_wajib'));
      jawaban.namaKarakter = nama.trim();
    }
    if (langkah === 'alergi') jawaban.alergi = alergi.trim();
    if (i < langkahList.length - 1) {
      setI((n) => n + 1);
      return;
    }
    setLoading(true);
    const [hasil, error] = await simpanSurvei(jawaban);
    setLoading(false);
    if (error != null) return showSnack(error);
    const extra: HasilSurvei = { baru: hasil as SurveiModel, lama: sebelumnya };
    go('anemia', extra);
  };

  const pilihan = (kunci: string, opsi: Opsi[], terpilih: string, onPilih: (v: string) => void) => (
    <DaftarPilihan kunci={kunci} opsi={opsi} terpilih={terpilih} onPilih={onPilih} />
  );

  const ya = (kunci: string, nilai: boolean, onPilih: (v: boolean) => void) =>
    pilihan(
      kunci,
      [
        ['ya', t('ya')],
        ['tidak', t('tidak')],
      ],
      nilai ? 'ya' : 'tidak',
      (v) => onPilih(v === 'ya'),
    );

  const angka = (kunci: string, min: number, max: number, awal: number, onChanged: (v: number) => void) => (
    <View style={{ flex: 1 }}>
      <JudulLangkah kunci={kunci} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <RodaAngka key={langkah} min={min} max={max} awal={awal} onChanged={onChanged} />
      </View>
    </View>
  );

  const frekuensi = (): Opsi[] => FREKUENSI.map(([nilai, kunci]) => [nilai, t(kunci)] as Opsi);

  const isi = () => {
    switch (langkah) {
      case 'nama':
        return (
          <View style={{ flex: 1 }}>
            <JudulLangkah kunci="nama_karakter" />
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 }}>
              <Image source={GAMBAR.zimo_kaget} style={{ height: 230, width: 230 }} resizeMode="contain" />
              <View style={{ height: 14 }} />
              <View
                style={{
                  alignSelf: 'stretch',
                  borderRadius: 23,
                  backgroundColor: W.abu,
                  borderWidth: 2,
                  borderColor: W.hijau,
                }}
              >
                <Input
                  value={nama}
                  onChangeText={setNama}
                  placeholder={t('tulis_disini')}
                  maxLength={20}
                  textAlign="center"
                  autoCapitalize="words"
                  autoCorrect={false}
                  style={{ fontSize: 18, fontWeight: '700', color: W.teks, paddingHorizontal: 20, paddingVertical: 12 }}
                />
              </View>
            </View>
          </View>
        );
      case 'usia':
        return angka('tanya_usia', 5, 100, jawaban.usia, (v) => ubah((j) => (j.usia = v)));
      case 'gender':
        return pilihan(
          'tanya_gender',
          [
            ['L', t('laki'), <Wajah rambut="#212121" />],
            ['P', t('perempuan'), <Wajah rambut="#795548" />],
          ],
          jawaban.gender,
          (v) => ubah((j) => (j.gender = v)),
        );
      case 'tinggi':
        return angka('tanya_tinggi', 100, 220, jawaban.tinggi, (v) => ubah((j) => (j.tinggi = v)));
      case 'berat':
        return angka('tanya_berat', 20, 200, jawaban.berat, (v) => ubah((j) => (j.berat = v)));
      case 'aktivitas':
        return pilihan(
          'tanya_aktivitas',
          [
            ['ringan', t('ringan'), <BarAktivitas warna={W.merah} terisi={1} />],
            ['sedang', t('sedang'), <BarAktivitas warna={W.kuning} terisi={2} />],
            ['berat', t('berat'), <BarAktivitas warna={W.hijau} terisi={3} />],
          ],
          jawaban.aktivitas,
          (v) => ubah((j) => (j.aktivitas = v)),
        );
      case 'alergi':
        return (
          <View style={{ flex: 1 }}>
            <JudulLangkah kunci="tanya_alergi" />
            <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 32 }}>
              <View style={{ borderRadius: 23, backgroundColor: W.abu, borderWidth: 2, borderColor: W.hijau }}>
                <Input
                  value={alergi}
                  onChangeText={setAlergi}
                  placeholder={t('tulis_disini')}
                  textAlign="center"
                  style={{ fontSize: 18, fontWeight: '700', color: W.teks, paddingHorizontal: 20, paddingVertical: 12 }}
                />
              </View>
            </View>
          </View>
        );
      case 'kesemutan':
        return ya('tanya_kesemutan', jawaban.kesemutan, (v) => ubah((j) => (j.kesemutan = v)));
      case 'kulit':
        return ya('tanya_kulit', jawaban.kulitKering, (v) => ubah((j) => (j.kulitKering = v)));
      case 'sayur':
        return pilihan('tanya_sayur', frekuensi(), jawaban.sayur, (v) => ubah((j) => (j.sayur = v)));
      default:
        return pilihan('tanya_minuman', frekuensi(), jawaban.minuman, (v) => ubah((j) => (j.minuman = v)));
    }
  };

  return (
    <Aman>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flex: 1 }}>
          <View style={{ height: 8 }} />
          {langkah === 'nama' ? (
          <View style={{ alignItems: 'flex-start' }}>
            <BouncyTap onTap={kembali}>
              <View style={{ paddingHorizontal: 12, paddingVertical: 6 }}>
                <MaterialIcons name="chevron-left" size={34} color={W.hijauTua} />
              </View>
            </BouncyTap>
          </View>
        ) : (
          <BarSurvei progres={i / (langkahList.length - 1)} onKembali={kembali} />
        )}
        <View key={langkah} style={{ flex: 1 }}>
          {isi()}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24 }}>
          {langkah === 'nama' ? (
            <BouncyTap onTap={() => setNama(NAMA_ACAK[Math.floor(Math.random() * NAMA_ACAK.length)])}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  borderWidth: 1,
                  borderColor: W.hijau,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="casino" size={24} color={W.hijau} />
              </View>
            </BouncyTap>
          ) : (
            <View style={{ width: 48 }} />
          )}
          <TombolLanjut onTap={lanjut} loading={loading} />
          <View style={{ width: 48 }} />
        </View>
        </View>
      </KeyboardAvoidingView>
    </Aman>
  );
};

// ---------- Anemia ----------
export const AnemiaScreen = ({ baru, lama }: HasilSurvei) => {
  const { go } = useApp();
  const skala = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(skala, { toValue: 1, duration: 600, easing: Easing.out(Easing.elastic(1)), useNativeDriver: true }).start();
  }, [skala]);
  const risiko = baru.risikoAnemia;
  const warna = risiko ? W.merahTua : W.hijauTua;
  return (
    <Aman>
      <View style={{ flex: 1 }}>
        <View style={{ height: 8 }} />
        <BarSurvei progres={1} />
        <View style={{ height: 28 }} />
        <T style={{ fontSize: 27, fontWeight: '700', textAlign: 'center' }}>{t('resiko_anemia')}</T>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.Image
            source={risiko ? GAMBAR.zimo_sedih : GAMBAR.zimo_semangat}
            style={{ height: 280, transform: [{ scale: skala }] }}
            resizeMode="contain"
          />
        </View>
        <View
          style={{
            marginHorizontal: 20,
            padding: 18,
            backgroundColor: '#FFFFFF',
            borderRadius: 18,
            borderWidth: 2,
            borderColor: W.hijau,
          }}
        >
          <Text style={{ fontFamily: FONT.bold, fontSize: 13, lineHeight: 20.8, textAlign: 'center', color: W.teks }}>
            <Text>{`${t('anemia_awal')} `}</Text>
            <Text style={{ color: '#FFFFFF', backgroundColor: warna }}>
              {` ${t(risiko ? 'anemia_berisiko' : 'anemia_aman')} `}
            </Text>
            <Text>{` ${t(risiko ? 'anemia_saran_ya' : 'anemia_saran_tidak')}`}</Text>
          </Text>
        </View>
        <View style={{ height: 24 }} />
        <View style={{ alignItems: 'center' }}>
          <TombolLanjut onTap={() => go('hasil', { baru, lama })} />
        </View>
        <View style={{ height: 24 }} />
      </View>
    </Aman>
  );
};

// ---------- Hasil Gizi ----------
export const HasilGiziScreen = ({ baru, lama }: HasilSurvei) => {
  const { go } = useApp();
  const warna = statusColor(baru.status);
  const kartu = (isi: React.ReactNode, garis: string = W.hijau) => (
    <View
      style={{
        width: '100%',
        marginBottom: 14,
        padding: 16,
        backgroundColor: '#FFFFFF',
        borderRadius: 18,
        borderWidth: 2,
        borderColor: garis,
      }}
    >
      {isi}
    </View>
  );
  const baris = (label: string, nilai: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
      <View style={{ width: 130 }}>
        <T style={{ fontWeight: '700', fontSize: 13 }}>{label}</T>
      </View>
      <T style={{ fontWeight: '700', fontSize: 13 }}>{':  '}</T>
      <T style={{ flex: 1, color: W.abuTua, fontSize: 13, fontWeight: '500' }}>{nilai}</T>
    </View>
  );
  const berat = baru.berat.toFixed(baru.berat % 1 === 0 ? 0 : 1);
  return (
    <Aman>
      <View style={{ flex: 1 }}>
        <View style={{ height: 8 }} />
        <BarSurvei progres={1} />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
            <T style={{ fontSize: 26, fontWeight: '700' }}>{t('hasil_status')}</T>
            <View style={{ width: 6 }} />
            <T style={{ fontSize: 24 }}>🎉</T>
          </View>
          <View style={{ height: 20 }} />
          {kartu(
            <>
              <SkalaImt imt={baru.imt} />
              <View style={{ height: 10 }} />
              <T style={{ fontWeight: '700', fontSize: 13 }}>{`${t('imt_lengkap')} : ${baru.imt}`}</T>
            </>,
          )}
          {kartu(
            <>
              {baris(t('jenis_kelamin'), t(baru.gender === 'L' ? 'laki' : 'perempuan'))}
              {baris(t('tingkat_aktivitas'), t(baru.aktivitas))}
              {baris(t('usia'), `${baru.usia} ${t('tahun')}`)}
              {baris(t('berat_badan'), `${berat} ${t('kilogram')}`)}
              {baris(t('tinggi_badan'), `${baru.tinggi} ${t('sentimeter')}`)}
            </>,
          )}
          {kartu(
            <>
              <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
                <T style={{ fontSize: 18, fontWeight: '700' }}>{`${t('status_imt')}: `}</T>
                <T style={{ fontSize: 18, fontWeight: '800', color: warna }}>{`${Math.round(baru.imt)} `}</T>
                <View style={{ paddingHorizontal: 12, paddingVertical: 2, backgroundColor: warna, borderRadius: 6 }}>
                  <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>{t(`status_${baru.status}`)}</T>
                </View>
              </View>
              <View style={{ height: 8 }} />
              <T style={{ fontSize: 12.5, fontWeight: '600', lineHeight: 18.75, textAlign: 'center' }}>
                {t(`pesan_${baru.status}`)}
              </T>
            </>,
          )}
          {lama ? <KartuPerkembangan baru={baru} lama={lama} /> : null}
        </ScrollView>
        <View style={{ alignItems: 'center', paddingVertical: 16 }}>
          {/* Survei pertama lanjut ke telur Zimo, survei ulang langsung kembali ke beranda */}
          <TombolLanjut onTap={() => go(lama == null ? 'telur' : 'home')} />
        </View>
      </View>
    </Aman>
  );
};

// ---------- Telur ----------
export const TelurScreen = () => {
  const { go } = useApp();
  const [putar, setPutar] = useState(false);
  const goyang = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (putar) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(goyang, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(goyang, { toValue: 0, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [putar, goyang]);

  const keHome = () => go('home');

  if (putar) {
    return (
      <View style={{ flex: 1, backgroundColor: W.krem, alignItems: 'center', justifyContent: 'center' }}>
        <BouncyTap onTap={keHome}>
          <Video
            source={VIDEO_TELUR}
            style={{ width: 340, height: 600, maxWidth: '100%' }}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay
            useNativeControls={false}
            onPlaybackStatusUpdate={(status: any) => {
              if (status?.isLoaded && status.didJustFinish) keHome();
            }}
            onError={keHome}
          />
        </BouncyTap>
      </View>
    );
  }

  const rotate = goyang.interpolate({ inputRange: [0, 1], outputRange: ['-1.146deg', '1.146deg'] });

  return (
    <Aman>
      <View style={{ flex: 1, alignItems: 'stretch' }}>
        <View style={{ height: 40 }} />
        <View style={{ paddingHorizontal: 32 }}>
          <T style={{ fontSize: 27, fontWeight: '700', lineHeight: 35, textAlign: 'center' }}>{t('siap_bertemu')}</T>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.Image source={GAMBAR.telur} style={{ height: 260, transform: [{ rotate }] }} resizeMode="contain" />
        </View>
        <View style={{ alignItems: 'center' }}>
          <TombolLanjut onTap={() => setPutar(true)} />
        </View>
        <View style={{ height: 24 }} />
      </View>
    </Aman>
  );
};

// riwayatSurvei diekspor ulang untuk panel IMT
export { riwayatSurvei };
