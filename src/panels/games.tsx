import React, { useEffect, useState } from 'react';
import { BackHandler, ScrollView, View, useWindowDimensions } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { AsapRokok } from '../games/asap';
import { GameBakteri } from '../games/bakteri';
import { BacteriaDisaster } from '../games/disaster';
import { GelembungGizi } from '../games/gelembung';
import { TINTA } from '../games/desain';
import { SEHARI } from '../services/pramuat';
import { KuisKilat } from '../games/kuis';
import { LatarGame, TEMA, type KunciGame } from '../games/latar';
import { PiringPelangi } from '../games/piring';
import { ZimoRunner } from '../games/runner';
import { GameBudget, GameKartu, GameTangkap, SehatAtauTidak } from '../games/sederhana';
import { t } from '../i18n';
import { daftarMakanan, makananUntukGame } from '../services/beranda';
import { W, judul } from '../theme';
import type { Makanan } from '../types';
import { BouncyTap, T, type IkonNama } from '../ui';
import { MuatData, PanelKerangka } from '../widgets';

type KartuGame = {
  kunci: KunciGame;
  judul: string;
  desk: string;
  ikon: IkonNama;
  baru?: boolean;
};

const DAFTAR_GAME: KartuGame[] = [
  { kunci: 'asap', judul: 'game_asap', desk: 'game_asap_desc', ikon: 'smoke-free', baru: true },
  { kunci: 'disaster', judul: 'game_disaster', desk: 'game_disaster_desc', ikon: 'shield', baru: true },
  { kunci: 'gelembung', judul: 'game_gelembung', desk: 'game_gelembung_desc', ikon: 'bubble-chart', baru: true },
  { kunci: 'kuis', judul: 'game_kuis', desk: 'game_kuis_desc', ikon: 'quiz', baru: true },
  { kunci: 'piring', judul: 'game_piring', desk: 'game_piring_desc', ikon: 'restaurant' },
  { kunci: 'sehat', judul: 'game_sehat', desk: 'game_sehat_desc', ikon: 'fact-check' },
  { kunci: 'tangkap', judul: 'game_tangkap', desk: 'game_tangkap_desc', ikon: 'pan-tool' },
  { kunci: 'budget', judul: 'game_budget', desk: 'game_budget_desc', ikon: 'shopping-cart' },
  { kunci: 'kartu', judul: 'game_kartu', desk: 'game_kartu_desc', ikon: 'style' },
  { kunci: 'bakteri', judul: 'game_bakteri', desk: 'game_bakteri_desc', ikon: 'coronavirus' },
  { kunci: 'runner', judul: 'game_runner', desk: 'game_runner_desc', ikon: 'directions-run' },
];

export const GamesPanel = () => {
  const [main, setMain] = useState<KunciGame | null>(null);
  const { width } = useWindowDimensions();
  const kartuW = (width - 36 - 12) / 2;
  const selesai = () => setMain(null);
  const aktif = DAFTAR_GAME.find((g) => g.kunci === main);

  useEffect(() => {
    if (main == null) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setMain(null);
      return true;
    });
    return () => sub.remove();
  }, [main]);

  // Poster besar berganti setiap hari, sisanya tetap di daftar
  const hariIni = DAFTAR_GAME[Math.floor(Date.now() / 86400000) % DAFTAR_GAME.length];

  const lencana = (teks: string) => (
    <View style={{ position: 'absolute', left: 10, top: 10, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, borderWidth: 2.5, borderColor: TINTA, backgroundColor: W.kuning, transform: [{ rotate: '-4deg' }] }}>
      <T style={judul(13, TINTA)}>{teks}</T>
    </View>
  );

  const poster = (g: KartuGame) => (
    <BouncyTap key={g.kunci} onTap={() => setMain(g.kunci)} style={{ width: kartuW, marginBottom: 12 }}>
      <View style={{ borderRadius: 24, borderWidth: 3, borderColor: TINTA, overflow: 'hidden', backgroundColor: TEMA[g.kunci].panel }}>
        <View style={{ height: 116, borderBottomWidth: 3, borderColor: TINTA, overflow: 'hidden' }}>
          <LatarGame kunci={g.kunci} tokoh />
          {g.baru ? lencana(t('game_baru')) : null}
        </View>
        <View style={{ height: 70, paddingHorizontal: 11, justifyContent: 'center' }}>
          <T style={judul(17, '#FFFFFF')} numberOfLines={1} adjustsFontSizeToFit>{t(g.judul)}</T>
          <T style={{ color: '#FFFFFF', fontWeight: '500', fontSize: 11.5, lineHeight: 15, marginTop: 2 }} numberOfLines={2}>{t(g.desk)}</T>
        </View>
      </View>
    </BouncyTap>
  );

  const hub = (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 4, paddingBottom: 30 }}>
      <BouncyTap onTap={() => setMain(hariIni.kunci)} style={{ marginBottom: 14 }}>
        <View style={{ borderRadius: 28, borderWidth: 3, borderColor: TINTA, overflow: 'hidden', backgroundColor: TEMA[hariIni.kunci].panel }}>
          <View style={{ height: 176, borderBottomWidth: 3, borderColor: TINTA, overflow: 'hidden' }}>
            <LatarGame kunci={hariIni.kunci} tokoh />
            {lencana(t('games_hari_ini'))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 13 }}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <T style={judul(24, '#FFFFFF')} numberOfLines={1} adjustsFontSizeToFit>{t(hariIni.judul)}</T>
              <T style={{ color: '#FFFFFF', fontWeight: '500', fontSize: 13, marginTop: 1 }} numberOfLines={2}>{t(hariIni.desk)}</T>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', height: 44, paddingLeft: 10, paddingRight: 15, borderRadius: 22, borderWidth: 3, borderColor: TINTA, backgroundColor: W.kuning }}>
              <MaterialIcons name="play-arrow" size={25} color={TINTA} />
              <T style={{ ...judul(18, TINTA), marginLeft: 2 }}>{t('games_main')}</T>
            </View>
          </View>
        </View>
      </BouncyTap>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>{DAFTAR_GAME.filter((g) => g !== hariIni).map(poster)}</View>
    </ScrollView>
  );

  return (
    <PanelKerangka
      warna={main == null ? W.biru : TEMA[main].panel}
      warnaLencana={W.hijau}
      warnaIkon={W.kuning}
      warnaLabel={W.kuning}
      warnaTeksLabel={W.hijauTua}
      ikon={aktif?.ikon ?? 'sports-esports'}
      judul={aktif ? t(aktif.judul) : t('games')}
      tinggi={main == null ? 0.76 : 0.93}
      onTutup={main == null ? undefined : () => setMain(null)}
    >
      {main == null ? (
        hub
      ) : main === 'asap' ? (
        <AsapRokok onSelesai={selesai} />
      ) : main === 'disaster' ? (
        <BacteriaDisaster onSelesai={selesai} />
      ) : main === 'bakteri' ? (
        <GameBakteri onSelesai={selesai} />
      ) : main === 'runner' ? (
        <ZimoRunner onSelesai={selesai} />
      ) : main === 'kuis' ? (
        <KuisKilat onSelesai={selesai} />
      ) : (
        <MuatData<Makanan[]>
          kunci="makanan"
          segar={SEHARI}
          ambil={daftarMakanan}
          warnaLoading="#FFFFFF"
          builder={(daftar) => {
            const khusus = daftar.filter((m) => makananUntukGame(m));
            const pool = khusus.length >= 6 ? khusus : daftar;
            switch (main) {
              case 'gelembung':
                return <GelembungGizi daftar={pool} onSelesai={selesai} />;
              case 'sehat':
                return <SehatAtauTidak daftar={pool} onSelesai={selesai} />;
              case 'tangkap':
                return <GameTangkap daftar={pool} onSelesai={selesai} />;
              case 'budget':
                return <GameBudget daftar={pool} onSelesai={selesai} />;
              case 'kartu':
                return <GameKartu daftar={pool} onSelesai={selesai} />;
              default:
                return <PiringPelangi daftar={pool} onSelesai={selesai} />;
            }
          }}
        />
      )}
    </PanelKerangka>
  );
};
