import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { useApp } from '../context';
import { t } from '../i18n';
import { InstanScreen } from '../instan/InstanScreen';
import { tungguAntrean } from '../services/api';
import { ambilBeranda } from '../services/beranda';
import { praMuat } from '../services/pramuat';
import { FONT, W } from '../theme';
import type { BerandaModel } from '../types';
import { Aman, BouncyTap, IkonNama, T } from '../ui';
import { HudBeranda, StreakChip } from '../hud';
import { LatarBukit, MuatData, TeksTimbul } from '../widgets';
import { statusZimo } from '../zimo';
import { Zimo3D } from '../zimo3d/Zimo3D';
import { CobainPanel, ImtPanel, InformasiPanel, LeaderboardPanel, OlahragaPanel, PengaturanPanel, QuestPanel, StreakPanel, TokoPanel } from '../panels/umum';
import { GamesPanel } from '../panels/games';
import { MakanPanel } from '../panels/makan';
import { PengingatPanel } from '../panels/pengingat';

// Data kemarin tetap dipakai supaya beranda langsung tampil, tapi asupan hari ini mulai dari nol
const asupanBaru = (data: BerandaModel): BerandaModel => ({ ...data, asupan: { energi: 0, protein: 0, lemak: 0, karbo: 0 } });

export const HomeScreen = () => (
  <MuatData<BerandaModel>
    kunci="beranda"
    basi={asupanBaru}
    ambil={ambilBeranda}
    builder={(data, muatUlang) => <BerandaPager data={data} muatUlang={muatUlang} />}
  />
);

// Dua layar yang bisa digeser: Beranda <-> Instan
const BerandaPager = ({ data, muatUlang }: { data: BerandaModel; muatUlang: () => Promise<void> }) => {
  const { width: lebar, height: tinggi } = useWindowDimensions();
  const pager = useRef<ScrollView>(null);
  const [kunciGeser, setKunciGeser] = useState(false);
  const [halaman, setHalaman] = useState(0);
  statusZimo.kini = data.survei?.status;

  useEffect(() => {
    const jeda = setTimeout(praMuat, 600);
    return () => clearTimeout(jeda);
  }, []);

  const keInstan = useCallback(() => {
    setHalaman(1);
    pager.current?.scrollTo({ x: lebar, animated: true });
  }, [lebar]);
  const keBeranda = useCallback(() => {
    setHalaman(0);
    pager.current?.scrollTo({ x: 0, animated: true });
  }, [lebar]);
  const aturKunci = useCallback((k: boolean) => setKunciGeser(k), []);

  return (
    <View style={{ flex: 1, backgroundColor: W.krem }}>
      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        bounces={false}
        scrollEnabled={!kunciGeser}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ alignItems: 'stretch' }}
        style={{ flex: 1 }}
        onMomentumScrollEnd={(e) => {
          const hal = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, lebar));
          setHalaman(hal === 1 ? 1 : 0);
        }}
      >
        <View style={{ width: lebar, height: tinggi }}>
          <Beranda data={data} muatUlang={muatUlang} onKeInstan={keInstan} aktif={halaman === 0} />
        </View>
        <View style={{ width: lebar, height: tinggi }}>
          <InstanScreen
            aktif={halaman === 1}
            statusGizi={data.survei?.status}
            onKunciGeser={aturKunci}
            onKembaliBeranda={keBeranda}
          />
        </View>
      </ScrollView>
    </View>
  );
};

const Sisi = ({ ikon, label, onTap }: { ikon: IkonNama; label: string; onTap: () => void }) => (
  <View style={{ marginBottom: 2, width: 66 }}>
    <BouncyTap onTap={onTap}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 48, height: 48, borderRadius: 17, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name={ikon} color={W.biru} size={28} />
        </View>
        <View style={{ height: 2 }} />
        <T
          style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 10.5, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.54)', textShadowRadius: 3 }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {label}
        </T>
      </View>
    </BouncyTap>
  </View>
);

const Menu = ({ label, ikon, warnaIkon, latar, lebar, onTap }: { label: string; ikon: IkonNama; warnaIkon: string; latar: string; lebar: number; onTap: () => void }) => {
  const sisi = Math.min(76, Math.max(48, lebar));
  return (
    <BouncyTap onTap={onTap} style={{ flex: 1 }}>
      <View style={{ paddingLeft: 6, paddingRight: 6, paddingTop: 10, paddingBottom: 8, borderRadius: 22, backgroundColor: 'rgba(111,132,101,0.92)' }}>
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: sisi, height: sisi, borderRadius: sisi * 0.34, backgroundColor: latar, alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name={ikon} color={warnaIkon} size={sisi * 0.58} />
          </View>
          <View style={{ height: 7 }} />
          <View style={{ alignSelf: 'stretch', paddingVertical: 4, borderRadius: 8, backgroundColor: '#4F5E48', alignItems: 'center' }}>
            <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14, textAlign: 'center' }} numberOfLines={1} adjustsFontSizeToFit>
              {label}
            </T>
          </View>
        </View>
      </View>
    </BouncyTap>
  );
};

const Beranda = ({
  data,
  muatUlang,
  onKeInstan,
  aktif,
}: {
  data: BerandaModel;
  muatUlang: () => Promise<void>;
  onKeInstan: () => void;
  aktif: boolean;
}) => {
  const { bukaPanel, go, push, adaOverlay } = useApp();
  const { height: tinggi, width: lebar } = useWindowDimensions();

  const buka = async (node: React.ReactNode) => {
    await bukaPanel(node);
    await tungguAntrean();
    await muatUlang();
  };

  const menuLebar = (lebar - 24 - 18) / 4 - 12;

  return (
    <View style={{ flex: 1 }}>
      <LatarBukit warna={data.latar} />
      <Aman style={{ backgroundColor: 'transparent' }}>
        <View style={{ flex: 1 }}>
          <View style={{ position: 'absolute', top: 8, left: 0, right: 0 }}>
            <HudBeranda
              data={data}
              onImt={() => buka(<ImtPanel data={data} />)}
              onStreak={() => buka(<StreakPanel />)}
            />
          </View>
          <View style={{ position: 'absolute', top: tinggi * 0.17, left: 0, right: 0 }}>
            <BouncyTap onTap={() => buka(<PengaturanPanel data={data} />)}>
              <View style={{ alignItems: 'center' }}>
                <TeksTimbul teks={t('haloo')} ukuran={44} />
                <TeksTimbul teks={data.user.namaKarakter} ukuran={44} />
              </View>
            </BouncyTap>
          </View>
          <View style={{ position: 'absolute', top: tinggi * 0.36, left: 0, right: 0 }}>
            <View style={{ alignItems: 'center' }}>
              <Zimo3D tinggi={tinggi * 0.34} baju={data.baju} status={data.survei?.status} aktif={aktif && !adaOverlay} />
              <View style={{ width: 150, height: 22, borderRadius: 40, backgroundColor: 'rgba(0,0,0,0.14)', marginTop: -12 }} />
            </View>
          </View>
          <View style={{ position: 'absolute', left: 12, top: tinggi * 0.32 }}>
            <Sisi ikon="assignment" label={t('quest')} onTap={() => buka(<QuestPanel />)} />
            <Sisi ikon="checkroom" label={t('baju')} onTap={() => buka(<TokoPanel jenis="baju" />)} />
            <Sisi ikon="fitness-center" label={t('olahraga')} onTap={() => buka(<OlahragaPanel />)} />
            <Sisi ikon="notifications-active" label={t('pengingat')} onTap={() => buka(<PengingatPanel />)} />
          </View>
          <View style={{ position: 'absolute', right: 12, top: tinggi * 0.37 }}>
            <Sisi ikon="storefront" label={t('toko')} onTap={() => buka(<TokoPanel jenis="latar" />)} />
            <Sisi ikon="menu-book" label={t('informasi')} onTap={() => buka(<InformasiPanel />)} />
            <Sisi ikon="settings" label={t('pengaturan')} onTap={() => buka(<PengaturanPanel data={data} />)} />
          </View>
          <BouncyTap onTap={onKeInstan} style={{ position: 'absolute', right: 0, top: tinggi * 0.21 }}>
            <View
              style={{
                width: 46,
                paddingVertical: 9,
                borderTopLeftRadius: 20,
                borderBottomLeftRadius: 20,
                backgroundColor: W.kuning,
                alignItems: 'center',
                borderWidth: 2,
                borderRightWidth: 0,
                borderColor: W.teks,
              }}
            >
              <MaterialIcons name="auto-awesome" size={19} color={W.teks} />
              <T style={{ fontSize: 9, fontWeight: '900', color: W.teks, marginTop: 3 }}>{t('instan_judul')}</T>
              <MaterialIcons name="chevron-left" size={17} color={W.teks} style={{ marginTop: -2 }} />
            </View>
          </BouncyTap>
          {data.perluSurvei ? (
            <View style={{ position: 'absolute', left: 16, right: 16, bottom: 168 }}>
              <BouncyTap onTap={() => (data.survei == null ? go('survei') : push('survei', data.survei))}>
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: W.kuning, borderRadius: 20, borderWidth: 2, borderColor: W.teks }}>
                  <T style={{ fontSize: 26 }}>📋</T>
                  <View style={{ width: 10 }} />
                  <T style={{ flex: 1, fontWeight: '700', fontSize: 12.5, lineHeight: 16.9 }}>
                    {data.survei == null ? t('banner_pertama') : t('banner_ulang', { n: String(data.survei.hariLalu) })}
                  </T>
                  <MaterialIcons name="chevron-right" color={W.teks} size={24} />
                </View>
              </BouncyTap>
            </View>
          ) : null}
          <View style={{ position: 'absolute', left: 12, right: 12, bottom: 12, flexDirection: 'row' }}>
            <Menu label={t('games')} ikon="sports-esports" warnaIkon={W.kuning} latar={W.hijau} lebar={menuLebar} onTap={() => buka(<GamesPanel />)} />
            <View style={{ width: 6 }} />
            <Menu label={t('makan')} ikon="add" warnaIkon={W.hijau} latar="#FFFFFF" lebar={menuLebar} onTap={() => buka(<MakanPanel data={data} />)} />
            <View style={{ width: 6 }} />
            <Menu label={t('cobain')} ikon="restaurant" warnaIkon={W.emas} latar={W.hijau} lebar={menuLebar} onTap={() => buka(<CobainPanel data={data} />)} />
            <View style={{ width: 6 }} />
            <Menu label={t('leaderboard')} ikon="emoji-events" warnaIkon={W.kuning} latar={W.merah} lebar={menuLebar} onTap={() => buka(<LeaderboardPanel data={data} />)} />
          </View>
        </View>
      </Aman>
    </View>
  );
};
