import React, { useEffect, useState } from 'react';
import { BackHandler, ScrollView, View, useWindowDimensions } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';

import { AsapRokok } from '../games/asap';
import { GameBakteri } from '../games/bakteri';
import { BacteriaDisaster } from '../games/disaster';
import { GelembungGizi } from '../games/gelembung';
import { KuisKilat } from '../games/kuis';
import { PiringPelangi } from '../games/piring';
import { ZimoRunner } from '../games/runner';
import { GameBudget, GameKartu, GameTangkap, SehatAtauTidak } from '../games/sederhana';
import { t } from '../i18n';
import { daftarMakanan, makananUntukGame } from '../services/beranda';
import { W } from '../theme';
import type { Makanan } from '../types';
import { BouncyTap, T, type IkonNama } from '../ui';
import { MuatData, PanelKerangka } from '../widgets';

type KunciGame = 'asap' | 'disaster' | 'gelembung' | 'kuis' | 'piring' | 'sehat' | 'tangkap' | 'budget' | 'kartu' | 'bakteri' | 'runner';

type KartuGame = {
  kunci: KunciGame;
  judul: string;
  desk: string;
  ikon: IkonNama;
  emoji: string;
  warna: [string, string];
  baru?: boolean;
};

const DAFTAR_GAME: KartuGame[] = [
  { kunci: 'asap', judul: 'game_asap', desk: 'game_asap_desc', ikon: 'smoke-free', emoji: '💨', warna: ['#5C6BC0', '#303F9F'], baru: true },
  { kunci: 'disaster', judul: 'game_disaster', desk: 'game_disaster_desc', ikon: 'shield', emoji: '🛡️', warna: ['#7B1FA2', '#4A148C'], baru: true },
  { kunci: 'gelembung', judul: 'game_gelembung', desk: 'game_gelembung_desc', ikon: 'bubble-chart', emoji: '🫧', warna: ['#41B6E6', '#246BCE'], baru: true },
  { kunci: 'kuis', judul: 'game_kuis', desk: 'game_kuis_desc', ikon: 'quiz', emoji: '🧠', warna: ['#F0B43C', '#D97A1C'], baru: true },
  { kunci: 'piring', judul: 'game_piring', desk: 'game_piring_desc', ikon: 'restaurant', emoji: '🌈', warna: ['#F2994A', '#D96B27'] },
  { kunci: 'sehat', judul: 'game_sehat', desk: 'game_sehat_desc', ikon: 'fact-check', emoji: '✅', warna: ['#2FA88A', '#157A6E'] },
  { kunci: 'tangkap', judul: 'game_tangkap', desk: 'game_tangkap_desc', ikon: 'pan-tool', emoji: '🧺', warna: ['#3C9AD9', '#256CA8'] },
  { kunci: 'budget', judul: 'game_budget', desk: 'game_budget_desc', ikon: 'shopping-cart', emoji: '🛒', warna: ['#E8B53A', '#C98A1B'] },
  { kunci: 'kartu', judul: 'game_kartu', desk: 'game_kartu_desc', ikon: 'style', emoji: '🃏', warna: ['#8A6FE8', '#5A43B5'] },
  { kunci: 'bakteri', judul: 'game_bakteri', desk: 'game_bakteri_desc', ikon: 'coronavirus', emoji: '🦠', warna: ['#E85776', '#A92E58'] },
  { kunci: 'runner', judul: 'game_runner', desk: 'game_runner_desc', ikon: 'directions-run', emoji: '🏃', warna: ['#3FB7CC', '#1E7892'] },
];

export const GamesPanel = () => {
  const [main, setMain] = useState<KunciGame | null>(null);
  const { width } = useWindowDimensions();
  const kartuW = (width - 40 - 12) / 2;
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

  const kartu = (g: KartuGame) => (
    <BouncyTap key={g.kunci} onTap={() => setMain(g.kunci)} style={{ width: kartuW, marginBottom: 12 }}>
      <LinearGradient
        colors={g.warna}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ height: 150, borderRadius: 26, padding: 12, justifyContent: 'space-between', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', elevation: 4, shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } }}
      >
        <View pointerEvents="none" style={{ position: 'absolute', right: -30, top: -34, width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(255,255,255,0.13)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', right: 4, top: 6, width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(255,255,255,0.08)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: -24, bottom: -36, width: 92, height: 92, borderRadius: 46, backgroundColor: 'rgba(0,0,0,0.1)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: -30, top: 42, width: 170, height: 16, backgroundColor: 'rgba(255,255,255,0.06)', transform: [{ rotate: '-18deg' }] }} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.22)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name={g.ikon} size={23} color="#FFFFFF" />
          </View>
          <View style={{ alignItems: 'center' }}>
            {g.baru ? (
              <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: W.kuning, elevation: 2 }}>
                <T style={{ fontSize: 8.5, fontWeight: '900', color: W.hijauTua, letterSpacing: 0.5 }}>{t('game_baru')}</T>
              </View>
            ) : null}
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.94)', alignItems: 'center', justifyContent: 'center', marginTop: g.baru ? 4 : 2, transform: [{ rotate: '-7deg' }], elevation: 2 }}>
              <T style={{ fontSize: 23, lineHeight: 27 }}>{g.emoji}</T>
            </View>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <View style={{ flex: 1, marginRight: 5 }}>
            <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13.5, lineHeight: 17, textShadowColor: 'rgba(0,0,0,0.24)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } }} numberOfLines={1}>
              {t(g.judul)}
            </T>
            <T style={{ color: 'rgba(255,255,255,0.9)', fontWeight: '600', fontSize: 10.5, lineHeight: 14, marginTop: 2 }} numberOfLines={2}>
              {t(g.desk)}
            </T>
          </View>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.24)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)', alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name="play-arrow" size={19} color="#FFFFFF" />
          </View>
        </View>
      </LinearGradient>
    </BouncyTap>
  );

  const judulSeksi = (ikon: IkonNama, teks: string, warna: string, jumlah: number) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 9 }}>
      <View style={{ width: 24, height: 24, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
        <MaterialIcons name={ikon} size={15} color={warna} />
      </View>
      <View style={{ width: 6 }} />
      <T style={{ color: warna, fontSize: 11.5, fontWeight: '900', letterSpacing: 1.2, textTransform: 'uppercase' }}>{teks}</T>
      <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.14)', marginHorizontal: 9 }} />
      <View style={{ minWidth: 24, height: 22, paddingHorizontal: 7, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '900' }}>{String(jumlah)}</T>
      </View>
    </View>
  );

  const baru = DAFTAR_GAME.filter((g) => g.baru);
  const semua = DAFTAR_GAME.filter((g) => !g.baru);

  const hub = (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 30 }}>
      <LinearGradient colors={['#6E8F2E', '#2E8B6B', '#1D7E9B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 24, padding: 14, marginBottom: 15, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
        <View pointerEvents="none" style={{ position: 'absolute', right: -22, top: -28, width: 98, height: 98, borderRadius: 49, backgroundColor: 'rgba(255,255,255,0.12)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', right: 52, bottom: -40, width: 82, height: 82, borderRadius: 41, backgroundColor: 'rgba(0,0,0,0.08)' }} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 50, height: 50, borderRadius: 17, backgroundColor: W.kuning, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-4deg' }], elevation: 3 }}>
            <MaterialIcons name="sports-esports" size={29} color={W.hijauTua} />
          </View>
          <View style={{ width: 11 }} />
          <View style={{ flex: 1 }}>
            <T style={{ color: W.kuning, fontSize: 9.5, fontWeight: '900', letterSpacing: 1.1, textTransform: 'uppercase' }}>{t('games_hero')}</T>
            <View style={{ height: 2 }} />
            <T style={{ color: '#FFFFFF', fontSize: 12.5, lineHeight: 17, fontWeight: '700' }}>{t('games_sub')}</T>
            <View style={{ height: 5 }} />
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.18)' }}>
                <MaterialIcons name="auto-awesome" size={12} color={W.kuning} />
                <View style={{ width: 4 }} />
                <T style={{ color: '#FFFFFF', fontSize: 9.5, fontWeight: '800' }}>{t('games_jumlah', { n: String(DAFTAR_GAME.length) })}</T>
              </View>
            </View>
          </View>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center', marginLeft: 4 }}>
            <T style={{ fontSize: 22 }}>🎮</T>
          </View>
        </View>
      </LinearGradient>
      {judulSeksi('auto-awesome', t('game_baru'), W.kuning, baru.length)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>{baru.map(kartu)}</View>
      <View style={{ height: 5 }} />
      {judulSeksi('grid-view', t('games_semua'), '#FFFFFF', semua.length)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>{semua.map(kartu)}</View>
    </ScrollView>
  );

  return (
    <PanelKerangka
      warna={W.biru}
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
