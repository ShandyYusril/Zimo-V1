import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { pilihTeks, t } from '../i18n';
import { bunyiKlik, bunyiZimo } from '../services/suara';
import { W, judul } from '../theme';
import { T } from '../ui';
import { Arena, HasilGame, HudGame, Pop, SampulGame, TINTA } from './desain';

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
// Warna pilihan A-D [muka, sisi]
const WARNA_PILIHAN: [string, string][] = [
  ['#FF8A80', '#C2483F'],
  ['#7CCBF5', '#2F86B8'],
  ['#FFD95C', '#C79A12'],
  ['#93DE8A', '#4B9A43'],
];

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
      <SampulGame
        kunci="kuis"
        judul={t('game_kuis_intro')}
        hint={t('game_kuis_hint')}
        tombol={t('game_kuis_mulai')}
        onMulai={mulaiKuis}
        info={[
          { ikon: 'timer', teks: t('game_kuis_detik', { n: String(DETIK) }) },
          { ikon: 'quiz', teks: t('game_kuis_jumlah', { n: String(TOTAL) }) },
        ]}
      />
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
      <HudGame sisa={sisa} total={DETIK} poin={skor} />
      <ScrollView contentContainerStyle={{ paddingBottom: 10 }} showsVerticalScrollIndicator={false}>
        <Arena kunci="kuis" tinggi={224} style={{ marginBottom: 12 }}>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26 }}>
            <Pop kunci={nomor} style={{ alignSelf: 'stretch' }}>
              <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 16, borderRadius: 24, borderWidth: 3, borderColor: TINTA, backgroundColor: '#FFFFFF', alignItems: 'center' }}>
                <T style={{ fontSize: 44, lineHeight: 56 }}>{soal.ikon}</T>
                <T style={{ ...judul(20, TINTA), textAlign: 'center', marginTop: 4 }}>{pilihTeks(soal.tanyaId, soal.tanyaEn)}</T>
              </View>
            </Pop>
          </View>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 10, flexDirection: 'row', justifyContent: 'center' }} accessibilityLabel={t('game_kuis_soal', { n: String(nomor + 1), t: String(TOTAL) })}>
            {SOAL.map((_, i) => (
              <View key={i} style={{ width: i === nomor ? 22 : 11, height: 11, marginHorizontal: 3, borderRadius: 6, borderWidth: 2, borderColor: TINTA, backgroundColor: i <= nomor ? W.kuning : '#FFFFFF' }} />
            ))}
          </View>
        </Arena>
        {soal.pilihan.map((p, i) => {
          const kunci = sudahJawab && i === soal.benar;
          const salahPilih = sudahJawab && dipilih === i && i !== soal.benar;
          const [muka, sisi] = kunci ? ['#5FD07F', '#2B8A4A'] : salahPilih ? ['#F2444A', '#A3262B'] : WARNA_PILIHAN[i];
          return (
            <Pressable
              key={p.id}
              onPress={() => jawab(i)}
              disabled={sudahJawab}
              style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: muka, borderWidth: 3, borderBottomWidth: 7, borderColor: TINTA, marginBottom: 9, opacity: sudahJawab && !kunci && !salahPilih ? 0.45 : 1 }}
            >
              <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: sisi, alignItems: 'center', justifyContent: 'center' }}>
                {kunci ? <MaterialIcons name="check" size={24} color="#FFFFFF" /> : salahPilih ? <MaterialIcons name="close" size={24} color="#FFFFFF" /> : <T style={judul(19, '#FFFFFF')}>{String.fromCharCode(65 + i)}</T>}
              </View>
              <View style={{ width: 10 }} />
              <T style={{ flex: 1, color: salahPilih ? '#FFFFFF' : TINTA, fontWeight: '700', fontSize: 15, lineHeight: 20 }}>{pilihTeks(p.id, p.en)}</T>
            </Pressable>
          );
        })}
        {sudahJawab && teksUmpan != null ? (
          <View style={{ marginTop: 2, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 18, borderWidth: 3, borderColor: TINTA, backgroundColor: dipilih === -1 || !benar ? '#FFE1DF' : '#DDF7CF' }}>
            <T style={judul(18, dipilih === -1 || !benar ? W.merahTua : '#256B3E')}>{teksUmpan}</T>
            <View style={{ height: 3 }} />
            <T style={{ fontWeight: '600', fontSize: 13, lineHeight: 18, color: W.teks }}>{pilihTeks(soal.faktaId, soal.faktaEn)}</T>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};
