import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { pilihTeks, t } from '../i18n';
import { bunyiKlik, bunyiZimo } from '../services/suara';
import { W, judul } from '../theme';
import { T, Tombol } from '../ui';
import { HasilGame } from '../widgets';
import { ZimoInteraktif } from '../zimo';

type Pilihan = { id: string; en: string };
type Soal = {
  ikon: string;
  tanyaId: string;
  tanyaEn: string;
  pilihan: Pilihan[];
  benar: number;
  faktaId: string;
  faktaEn: string;
};

const SOAL: Soal[] = [
  {
    ikon: '🥚',
    tanyaId: 'Makanan mana yang paling kaya protein?',
    tanyaEn: 'Which food is richest in protein?',
    pilihan: [
      { id: 'Nasi putih', en: 'White rice' },
      { id: 'Telur', en: 'Egg' },
      { id: 'Gula pasir', en: 'Sugar' },
      { id: 'Minyak goreng', en: 'Cooking oil' },
    ],
    benar: 1,
    faktaId: 'Telur adalah sumber protein berkualitas tinggi.',
    faktaEn: 'Eggs are a high-quality protein source.',
  },
  {
    ikon: '🍊',
    tanyaId: 'Buah mana yang banyak mengandung vitamin C?',
    tanyaEn: 'Which fruit is rich in vitamin C?',
    pilihan: [
      { id: 'Daging sapi', en: 'Beef' },
      { id: 'Nasi', en: 'Rice' },
      { id: 'Jeruk', en: 'Orange' },
      { id: 'Mentega', en: 'Butter' },
    ],
    benar: 2,
    faktaId: 'Jeruk membantu daya tahan tubuh karena vitamin C-nya.',
    faktaEn: 'Oranges support immunity thanks to their vitamin C.',
  },
  {
    ikon: '🍚',
    tanyaId: 'Mana sumber karbohidrat utama?',
    tanyaEn: 'Which is a main source of carbohydrates?',
    pilihan: [
      { id: 'Telur', en: 'Egg' },
      { id: 'Apel', en: 'Apple' },
      { id: 'Nasi', en: 'Rice' },
      { id: 'Bayam', en: 'Spinach' },
    ],
    benar: 2,
    faktaId: 'Nasi memberi energi untuk belajar dan bermain.',
    faktaEn: 'Rice gives energy for studying and playing.',
  },
  {
    ikon: '💧',
    tanyaId: 'Minuman terbaik untuk menjaga hidrasi?',
    tanyaEn: 'Best drink to stay hydrated?',
    pilihan: [
      { id: 'Soda', en: 'Soda' },
      { id: 'Air putih', en: 'Water' },
      { id: 'Teh manis', en: 'Sweet tea' },
      { id: 'Kopi susu', en: 'Milk coffee' },
    ],
    benar: 1,
    faktaId: 'Air putih menghidrasi tanpa tambahan gula.',
    faktaEn: 'Water hydrates without added sugar.',
  },
  {
    ikon: '🥬',
    tanyaId: 'Sayuran hijau mana yang kaya zat besi?',
    tanyaEn: 'Which green vegetable is rich in iron?',
    pilihan: [
      { id: 'Wortel', en: 'Carrot' },
      { id: 'Kentang', en: 'Potato' },
      { id: 'Bayam', en: 'Spinach' },
      { id: 'Jagung', en: 'Corn' },
    ],
    benar: 2,
    faktaId: 'Bayam kaya zat besi dan serat.',
    faktaEn: 'Spinach is rich in iron and fibre.',
  },
  {
    ikon: '🥣',
    tanyaId: 'Pilihan sarapan paling seimbang?',
    tanyaEn: 'Most balanced breakfast choice?',
    pilihan: [
      { id: 'Gorengan + soda', en: 'Fried snacks + soda' },
      { id: 'Permen + kopi', en: 'Candy + coffee' },
      { id: 'Oat + buah + susu', en: 'Oats + fruit + milk' },
      { id: 'Keripik + es krim', en: 'Chips + ice cream' },
    ],
    benar: 2,
    faktaId: 'Karbo, protein, dan buah membuat sarapan lengkap.',
    faktaEn: 'Carbs, protein, and fruit make a complete breakfast.',
  },
  {
    ikon: '🌱',
    tanyaId: 'Mana sumber protein nabati?',
    tanyaEn: 'Which is a plant-based protein source?',
    pilihan: [
      { id: 'Keju', en: 'Cheese' },
      { id: 'Tahu dan tempe', en: 'Tofu and tempeh' },
      { id: 'Daging ayam', en: 'Chicken' },
      { id: 'Ikan', en: 'Fish' },
    ],
    benar: 1,
    faktaId: 'Tahu dan tempe adalah protein nabati terjangkau.',
    faktaEn: 'Tofu and tempeh are affordable plant proteins.',
  },
  {
    ikon: '💪',
    tanyaId: 'Zat gizi apa yang membantu membangun otot?',
    tanyaEn: 'Which nutrient helps build muscles?',
    pilihan: [
      { id: 'Gula', en: 'Sugar' },
      { id: 'Garam', en: 'Salt' },
      { id: 'Pewarna', en: 'Food colouring' },
      { id: 'Protein', en: 'Protein' },
    ],
    benar: 3,
    faktaId: 'Protein membantu pertumbuhan dan perbaikan otot.',
    faktaEn: 'Protein supports muscle growth and repair.',
  },
];

const TOTAL = SOAL.length;
const DETIK = 8;

export const KuisKilat = ({ onSelesai }: { onSelesai: () => void }) => {
  const [mulai, setMulai] = useState(false);
  const [nomor, setNomor] = useState(0);
  const [sisa, setSisa] = useState(DETIK);
  const [dipilih, setDipilih] = useState<number | null>(null);
  const [benar, setBenar] = useState(false);
  const [skor, setSkor] = useState(0);
  const [habis, setHabis] = useState(false);
  const lanjutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (lanjutTimer.current) clearTimeout(lanjutTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!mulai || habis || dipilih != null) return;
    const id = setInterval(() => {
      setSisa((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [mulai, habis, dipilih, nomor]);

  const jadwalkanLanjut = () => {
    if (lanjutTimer.current) clearTimeout(lanjutTimer.current);
    lanjutTimer.current = setTimeout(() => {
      lanjutTimer.current = null;
      if (nomor + 1 >= TOTAL) {
        setHabis(true);
        return;
      }
      setNomor((n) => n + 1);
      setDipilih(null);
      setBenar(false);
      setSisa(DETIK);
    }, 1600);
  };
  const lanjutRef = useRef(jadwalkanLanjut);
  lanjutRef.current = jadwalkanLanjut;

  useEffect(() => {
    if (!mulai || habis || dipilih != null || sisa > 0) return;
    setDipilih(-1);
    setBenar(false);
    bunyiZimo();
    lanjutRef.current();
  }, [sisa, mulai, habis, dipilih, nomor]);

  const mulaiKuis = () => {
    if (mulai) return;
    setNomor(0);
    setSisa(DETIK);
    setDipilih(null);
    setBenar(false);
    setSkor(0);
    setHabis(false);
    setMulai(true);
  };

  const jawab = (i: number) => {
    if (!mulai || habis || dipilih != null) return;
    const ok = i === SOAL[nomor].benar;
    setDipilih(i);
    setBenar(ok);
    if (ok) {
      setSkor((s) => s + 1);
      bunyiKlik();
    } else bunyiZimo();
    jadwalkanLanjut();
  };

  if (habis) return <HasilGame skor={Math.min(10, Math.round((skor / TOTAL) * 10))} onSelesai={onSelesai} />;

  if (!mulai) {
    return (
      <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
        <ScrollView>
          <View style={{ alignItems: 'center' }}>
            <View style={{ height: 4 }} />
            <View style={{ width: 176, height: 176, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ position: 'absolute', width: 176, height: 176, borderRadius: 88, backgroundColor: '#163B5A' }} />
              <View style={{ position: 'absolute', top: 20, left: 16, width: 50, height: 50, borderRadius: 25, backgroundColor: W.kuning, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-12deg' }] }}>
                <T style={{ fontSize: 27, fontWeight: '900', color: W.hijauTua }}>?</T>
              </View>
              <View style={{ position: 'absolute', top: 42, right: 9, width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '10deg' }] }}>
                <MaterialIcons name="quiz" size={25} color={W.hijauTua} />
              </View>
              <View style={{ position: 'absolute', bottom: 16, left: 24, width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFE9A8', alignItems: 'center', justifyContent: 'center' }}>
                <T style={{ fontSize: 21 }}>💡</T>
              </View>
              <ZimoInteraktif tinggi={140} mode="panggung" />
            </View>
            <View style={{ height: 4 }} />
            <T style={{ ...judul(26, W.kuning), textAlign: 'center' }}>{t('game_kuis')}</T>
            <View style={{ height: 6 }} />
            <T style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'center' }}>{t('game_kuis_intro')}</T>
            <View style={{ height: 7 }} />
            <T style={{ color: 'rgba(255,255,255,0.86)', fontSize: 12.5, lineHeight: 18.1, fontWeight: '600', textAlign: 'center' }}>{t('game_kuis_hint')}</T>
            <View style={{ height: 12 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.16)', marginHorizontal: 4 }}>
                <MaterialIcons name="timer" size={16} color={W.kuning} />
                <View style={{ width: 4 }} />
                <T style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>{t('game_kuis_detik', { n: String(DETIK) })}</T>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.16)', marginHorizontal: 4 }}>
                <MaterialIcons name="star" size={16} color={W.kuning} />
                <View style={{ width: 4 }} />
                <T style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>{t('game_kuis_jumlah', { n: String(TOTAL) })}</T>
              </View>
            </View>
          </View>
        </ScrollView>
        <Tombol onTap={mulaiKuis} warna={W.kuning} warnaTeks={W.hijauTua} ikon="play-arrow" style={{ alignSelf: 'stretch' }}>
          {t('game_kuis_mulai')}
        </Tombol>
      </View>
    );
  }

  const soal = SOAL[nomor];
  const sudahJawab = dipilih != null;
  const teksUmpan = !sudahJawab
    ? null
    : dipilih === -1
      ? t('game_kuis_waktu')
      : benar
        ? t('game_kuis_benar')
        : t('game_kuis_salah');

  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)' }}>
          <MaterialIcons name="quiz" size={16} color={W.kuning} />
          <View style={{ width: 4 }} />
          <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{t('game_kuis_soal', { n: String(nomor + 1), t: String(TOTAL) })}</T>
        </View>
        <View style={{ width: 8 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)' }}>
          <MaterialIcons name="star" size={15} color={W.kuning} />
          <View style={{ width: 4 }} />
          <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{String(skor)}</T>
        </View>
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: sisa <= 3 && !sudahJawab ? 'rgba(242,68,74,0.4)' : 'rgba(255,255,255,0.16)' }}>
          <MaterialIcons name="timer" size={16} color={sisa <= 3 && !sudahJawab ? W.kuning : '#FFFFFF'} />
          <View style={{ width: 4 }} />
          <T style={{ color: sisa <= 3 && !sudahJawab ? W.kuning : '#FFFFFF', fontWeight: '900', fontSize: 13 }}>{`${sisa}s`}</T>
        </View>
      </View>
      <View style={{ height: 8 }} />
      <View style={{ height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' }}>
        <View style={{ width: `${((nomor + (sudahJawab ? 1 : 0)) / TOTAL) * 100}%`, height: 7, borderRadius: 4, backgroundColor: W.kuning }} />
      </View>
      <View style={{ height: 10 }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 10 }} showsVerticalScrollIndicator={false}>
        <View style={{ padding: 16, borderRadius: 26, backgroundColor: '#FFFFFF', alignItems: 'center' }}>
          <View style={{ width: 54, height: 54, borderRadius: 20, backgroundColor: '#FFF2CC', alignItems: 'center', justifyContent: 'center' }}>
            <T style={{ fontSize: 31 }}>{soal.ikon}</T>
          </View>
          <View style={{ height: 8 }} />
          <T style={{ fontSize: 16, fontWeight: '800', color: W.teks, textAlign: 'center', lineHeight: 22 }}>{pilihTeks(soal.tanyaId, soal.tanyaEn)}</T>
        </View>
        <View style={{ height: 10 }} />
        {soal.pilihan.map((p, i) => {
          const kunci = sudahJawab && i === soal.benar;
          const salahPilih = sudahJawab && dipilih === i && i !== soal.benar;
          const latar = kunci ? '#35A76B' : salahPilih ? '#E45B5B' : 'rgba(255,255,255,0.14)';
          const border = kunci ? '#C6E37F' : salahPilih ? '#FFD1D1' : 'rgba(255,255,255,0.42)';
          return (
            <Pressable
              key={p.id}
              onPress={() => jawab(i)}
              disabled={sudahJawab}
              style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, backgroundColor: latar, borderWidth: 2, borderColor: border, marginBottom: 8, opacity: sudahJawab && !kunci && !salahPilih ? 0.62 : 1 }}
            >
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: kunci ? '#FFFFFF' : salahPilih ? '#FFFFFF' : 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                {kunci ? (
                  <MaterialIcons name="check" size={18} color="#25854F" />
                ) : salahPilih ? (
                  <MaterialIcons name="close" size={18} color="#C43A3A" />
                ) : (
                  <T style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13 }}>{String.fromCharCode(65 + i)}</T>
                )}
              </View>
              <View style={{ width: 10 }} />
              <T style={{ flex: 1, color: '#FFFFFF', fontWeight: '700', fontSize: 13.5, lineHeight: 18 }}>{pilihTeks(p.id, p.en)}</T>
            </Pressable>
          );
        })}
        {sudahJawab && teksUmpan != null ? (
          <View style={{ marginTop: 2, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 18, backgroundColor: dipilih === -1 || !benar ? 'rgba(255,220,220,0.95)' : 'rgba(214,244,201,0.95)' }}>
            <T style={{ fontWeight: '900', fontSize: 14, color: dipilih === -1 || !benar ? W.merahTua : '#256B3E' }}>{teksUmpan}</T>
            <View style={{ height: 3 }} />
            <T style={{ fontWeight: '600', fontSize: 11.5, lineHeight: 16, color: W.teks }}>{pilihTeks(soal.faktaId, soal.faktaEn)}</T>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};
