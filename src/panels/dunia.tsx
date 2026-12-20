import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { pilihTeks, t } from '../i18n';
import { W, judul } from '../theme';
import { BouncyTap, T } from '../ui';
import { PanelKerangka } from '../widgets';

type Negara = {
  kode: string;
  bendera: string;
  namaId: string;
  namaEn: string;
  pokokId: string;
  pokokEn: string;
  menuId: string;
  menuEn: string;
  tipId: string;
  tipEn: string;
  warna: string;
};

const NEGARA: Negara[] = [
  {
    kode: 'id',
    bendera: '🇮🇩',
    namaId: 'Indonesia',
    namaEn: 'Indonesia',
    pokokId: 'Nasi, jagung, ubi, dan sagu',
    pokokEn: 'Rice, corn, cassava, and sago',
    menuId: 'Nasi + tempe/tahu + sayur bening + buah lokal',
    menuEn: 'Rice + tempeh/tofu + clear vegetable soup + local fruit',
    tipId: 'Protein nabati dari tempe dan tahu cocok melengkapi karbohidrat lokal.',
    tipEn: 'Plant protein from tempeh and tofu pairs well with local carbohydrates.',
    warna: '#E34B4B',
  },
  {
    kode: 'jp',
    bendera: '🇯🇵',
    namaId: 'Jepang',
    namaEn: 'Japan',
    pokokId: 'Nasi, mie soba, dan ubi',
    pokokEn: 'Rice, soba noodles, and sweet potato',
    menuId: 'Nasi + ikan panggang + miso + sayur hijau',
    menuEn: 'Rice + grilled fish + miso soup + green vegetables',
    tipId: 'Ikan dan kedelai membuat menu Jepang kaya protein dan omega-3.',
    tipEn: 'Fish and soy make Japanese meals rich in protein and omega-3.',
    warna: '#D9536F',
  },
  {
    kode: 'kr',
    bendera: '🇰🇷',
    namaId: 'Korea',
    namaEn: 'South Korea',
    pokokId: 'Nasi, barley, dan kentang',
    pokokEn: 'Rice, barley, and potato',
    menuId: 'Nasi + tahu/ikan + kimchi + sup sayur',
    menuEn: 'Rice + tofu/fish + kimchi + vegetable soup',
    tipId: 'Tambahkan sayur fermentasi agar serat dan probiotik lebih banyak.',
    tipEn: 'Add fermented vegetables for more fibre and probiotics.',
    warna: '#3F7ED8',
  },
  {
    kode: 'in',
    bendera: '🇮🇳',
    namaId: 'India',
    namaEn: 'India',
    pokokId: 'Roti gandum, nasi, dan lentil',
    pokokEn: 'Wheat flatbread, rice, and lentils',
    menuId: 'Chapati + dal + sayur + yogurt',
    menuEn: 'Chapati + dal + vegetables + yoghurt',
    tipId: 'Kombinasi lentil dan roti gandum memberi protein nabati serta serat.',
    tipEn: 'Lentils and whole-wheat bread provide plant protein and fibre.',
    warna: '#E08A2E',
  },
  {
    kode: 'mx',
    bendera: '🇲🇽',
    namaId: 'Meksiko',
    namaEn: 'Mexico',
    pokokId: 'Tortilla jagung, kacang, dan ubi',
    pokokEn: 'Corn tortilla, beans, and sweet potato',
    menuId: 'Tortilla + kacang hitam + tomat + alpukat',
    menuEn: 'Tortilla + black beans + tomato + avocado',
    tipId: 'Kacang-kacangan dan jagung membuat menu ini mengenyangkan dan berserat.',
    tipEn: 'Beans and corn make this meal filling and high in fibre.',
    warna: '#2E9B5B',
  },
  {
    kode: 'it',
    bendera: '🇮🇹',
    namaId: 'Italia',
    namaEn: 'Italy',
    pokokId: 'Pasta gandum, roti, dan kentang',
    pokokEn: 'Whole-wheat pasta, bread, and potato',
    menuId: 'Pasta gandum + tomat + kacang + sayur',
    menuEn: 'Whole-wheat pasta + tomato + beans + vegetables',
    tipId: 'Pilih saus tomat dan tambahkan kacang agar proteinnya lebih lengkap.',
    tipEn: 'Choose tomato sauce and add beans for more complete protein.',
    warna: '#3E9B57',
  },
  {
    kode: 'eg',
    bendera: '🇪🇬',
    namaId: 'Mesir',
    namaEn: 'Egypt',
    pokokId: 'Roti pita, lentil, dan beras',
    pokokEn: 'Pita bread, lentils, and rice',
    menuId: 'Pita + hummus + lentil + sayur segar',
    menuEn: 'Pita + hummus + lentils + fresh vegetables',
    tipId: 'Hummus dari kacang arab kaya protein nabati dan lemak sehat.',
    tipEn: 'Chickpea hummus is rich in plant protein and healthy fats.',
    warna: '#C69B2E',
  },
  {
    kode: 'ng',
    bendera: '🇳🇬',
    namaId: 'Nigeria',
    namaEn: 'Nigeria',
    pokokId: 'Ubi, plantain, dan beras',
    pokokEn: 'Cassava, plantain, and rice',
    menuId: 'Ubi + kacang + sayur hijau + buah',
    menuEn: 'Cassava + beans + leafy greens + fruit',
    tipId: 'Padukan umbi dengan kacang-kacangan agar gizinya lebih seimbang.',
    tipEn: 'Pair tubers with beans for a more balanced meal.',
    warna: '#2F9A72',
  },
  {
    kode: 'th',
    bendera: '🇹🇭',
    namaId: 'Thailand',
    namaEn: 'Thailand',
    pokokId: 'Nasi, ketan, dan mie beras',
    pokokEn: 'Rice, sticky rice, and rice noodles',
    menuId: 'Nasi + ikan/tahu + sayur + buah tropis',
    menuEn: 'Rice + fish/tofu + vegetables + tropical fruit',
    tipId: 'Gunakan bumbu segar dan batasi saus manis agar tetap sehat.',
    tipEn: 'Use fresh herbs and limit sweet sauces to keep it healthy.',
    warna: '#D85D8A',
  },
  {
    kode: 'br',
    bendera: '🇧🇷',
    namaId: 'Brasil',
    namaEn: 'Brazil',
    pokokId: 'Beras, kacang hitam, dan ubi',
    pokokEn: 'Rice, black beans, and cassava',
    menuId: 'Beras + kacang hitam + sayur + buah',
    menuEn: 'Rice + black beans + vegetables + fruit',
    tipId: 'Kacang hitam adalah sumber protein dan serat yang terjangkau.',
    tipEn: 'Black beans are an affordable source of protein and fibre.',
    warna: '#2E9B5B',
  },
  {
    kode: 'tr',
    bendera: '🇹🇷',
    namaId: 'Turki',
    namaEn: 'Türkiye',
    pokokId: 'Roti gandum, bulgur, dan kentang',
    pokokEn: 'Wheat bread, bulgur, and potato',
    menuId: 'Roti + lentil + sayur + yogurt',
    menuEn: 'Bread + lentils + vegetables + yoghurt',
    tipId: 'Bulgur dan lentil memberi serat serta protein nabati yang baik.',
    tipEn: 'Bulgur and lentils provide good fibre and plant protein.',
    warna: '#D84B4B',
  },
];

export const DuniaPanel = () => {
  const [pilih, setPilih] = useState(NEGARA[0].kode);
  const negara = NEGARA.find((n) => n.kode === pilih) ?? NEGARA[0];

  return (
    <PanelKerangka
      warna="#2F6F8F"
      warnaLencana={W.emas}
      warnaIkon={W.hijauTua}
      warnaLabel={W.kuning}
      warnaTeksLabel={W.hijauTua}
      ikon="public"
      judul={t('dunia_judul')}
    >
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 26 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', marginBottom: 14 }}>
          <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: W.kuning, alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name="travel-explore" size={27} color={W.hijauTua} />
          </View>
          <View style={{ width: 11 }} />
          <T style={{ flex: 1, color: '#FFFFFF', fontSize: 12.5, lineHeight: 18, fontWeight: '700' }}>{t('dunia_sub')}</T>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 8 }}>
          {NEGARA.map((n) => {
            const aktif = n.kode === pilih;
            return (
              <BouncyTap key={n.kode} onTap={() => setPilih(n.kode)} style={{ marginRight: 8 }}>
                <View
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 16,
                    backgroundColor: aktif ? W.kuning : 'rgba(255,255,255,0.16)',
                    borderWidth: 2,
                    borderColor: aktif ? '#FFFFFF' : 'transparent',
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <T style={{ fontSize: 18 }}>{n.bendera}</T>
                  <View style={{ width: 6 }} />
                  <T style={{ color: aktif ? W.hijauTua : '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{pilihTeks(n.namaId, n.namaEn)}</T>
                </View>
              </BouncyTap>
            );
          })}
        </ScrollView>

        <View style={{ height: 14 }} />
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 26, padding: 18, overflow: 'hidden' }}>
          <View pointerEvents="none" style={{ position: 'absolute', right: -36, top: -36, width: 130, height: 130, borderRadius: 65, backgroundColor: `${negara.warna}18` }} />
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 66, height: 66, borderRadius: 22, backgroundColor: `${negara.warna}22`, alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ fontSize: 36 }}>{negara.bendera}</T>
            </View>
            <View style={{ width: 12 }} />
            <View style={{ flex: 1 }}>
              <T style={{ ...judul(26, negara.warna), lineHeight: 29 }}>{pilihTeks(negara.namaId, negara.namaEn)}</T>
              <T style={{ color: W.abuTua, fontWeight: '700', fontSize: 11 }}>{t('dunia_pokok_label')}</T>
            </View>
          </View>
          <View style={{ height: 14 }} />
          <T style={{ color: W.hijauTua, fontWeight: '900', fontSize: 12.5 }}>{t('dunia_bahan')}</T>
          <T style={{ color: W.teks, fontWeight: '600', fontSize: 13, lineHeight: 19, marginTop: 3 }}>{pilihTeks(negara.pokokId, negara.pokokEn)}</T>
          <View style={{ height: 12 }} />
          <T style={{ color: W.hijauTua, fontWeight: '900', fontSize: 12.5 }}>{t('dunia_rekomendasi')}</T>
          <T style={{ color: W.teks, fontWeight: '600', fontSize: 13, lineHeight: 19, marginTop: 3 }}>{pilihTeks(negara.menuId, negara.menuEn)}</T>
          <View style={{ height: 12 }} />
          <View style={{ padding: 12, borderRadius: 16, backgroundColor: '#F4F8E8', flexDirection: 'row' }}>
            <MaterialIcons name="lightbulb" size={20} color={W.hijau} />
            <View style={{ width: 8 }} />
            <T style={{ flex: 1, color: W.hijauTua, fontWeight: '600', fontSize: 11.5, lineHeight: 16.5 }}>{pilihTeks(negara.tipId, negara.tipEn)}</T>
          </View>
        </View>

        <View style={{ height: 12 }} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 4 }}>
          <MaterialIcons name="info-outline" size={15} color="rgba(255,255,255,0.78)" />
          <View style={{ width: 6 }} />
          <T style={{ flex: 1, color: 'rgba(255,255,255,0.78)', fontWeight: '600', fontSize: 10.5, lineHeight: 15 }}>{t('dunia_catatan')}</T>
        </View>
      </ScrollView>
    </PanelKerangka>
  );
};
