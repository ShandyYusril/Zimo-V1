import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { t } from './i18n';
import { pingStreak } from './services/gamifikasi';
import { sinkronkanPengingatStreak } from './services/pengingat';
import { FONT, W } from './theme';
import type { BerandaModel, StreakStatus } from './types';
import { BouncyTap, T } from './ui';
import { formatKoin } from './widgets';

// Bar status di atas beranda: koin + status IMT, lalu bar Lemak/Karbo/Energi/Protein hari ini
export const HudBeranda = ({
  data,
  onImt,
  onStreak,
}: {
  data: BerandaModel;
  onImt: () => void;
  onStreak: () => void;
}) => {
  const k = data.survei?.kebutuhan;
  const a = data.asupan;
  const rasio = (nilai: number, target?: number) => (target == null || target === 0 ? 0 : nilai / target);

  const bar = (huruf: string, warna: string, isi: number, kiri: boolean) => {
    const lencana = (
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          backgroundColor: W.hijauTua,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <T style={{ fontFamily: FONT.judul, fontSize: 15, lineHeight: 17, color: warna }}>{huruf}</T>
      </View>
    );
    const persen = Math.min(1, Math.max(0, isi));
    const lintasan = (
      <View
        style={{
          flex: 1,
          height: 14,
          borderRadius: 7,
          borderWidth: 1.5,
          borderColor: W.teks,
          backgroundColor: '#8A8A80',
          overflow: 'hidden',
          flexDirection: kiri ? 'row' : 'row-reverse',
        }}
      >
        <View style={{ width: `${persen * 100}%`, height: '100%', backgroundColor: warna, borderRadius: 6 }} />
      </View>
    );
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {kiri ? (
          <>
            {lencana}
            <View style={{ width: 4 }} />
            {lintasan}
          </>
        ) : (
          <>
            {lintasan}
            <View style={{ width: 4 }} />
            {lencana}
          </>
        )}
      </View>
    );
  };

  const pilKoin = (
    <View style={{ height: 38 }}>
      <View
        style={{
          position: 'absolute',
          left: 12,
          right: 0,
          top: 5,
          height: 28,
          borderRadius: 14,
          backgroundColor: W.biru,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 38,
          paddingRight: 12,
        }}
      >
        <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>{formatKoin(data.user.koin)}</T>
      </View>
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 38,
          height: 38,
          borderRadius: 19,
          backgroundColor: W.hijauTua,
          borderWidth: 3,
          borderColor: W.kuning,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <T style={{ fontFamily: FONT.judul, fontSize: 22, lineHeight: 25, color: W.kuning }}>Z</T>
      </View>
    </View>
  );

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 16 }}>
      <View style={{ flex: 1 }}>
        {pilKoin}
        <View style={{ height: 8 }} />
        {bar('L', W.merah, rasio(a.lemak, k?.lemak), true)}
        <View style={{ height: 8 }} />
        {bar('K', W.oranye, rasio(a.karbo, k?.karbo), true)}
      </View>
      <View style={{ width: 16 }} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <BouncyTap onTap={onImt} style={{ flex: 1 }}>
            <View
              style={{
                height: 34,
                borderRadius: 17,
                backgroundColor: W.biru,
                flexDirection: 'row',
                alignItems: 'center',
                paddingLeft: 14,
                overflow: 'hidden',
              }}
            >
              <T style={{ flex: 1, textAlign: 'center', color: '#FFFFFF', fontWeight: '700', fontSize: 14 }}>
                {data.survei == null ? '-' : t(`status_${data.survei.status}`)}
              </T>
              <View
                style={{
                  paddingHorizontal: 12,
                  justifyContent: 'center',
                  backgroundColor: W.hijauTua,
                  borderRadius: 17,
                  alignSelf: 'stretch',
                }}
              >
                <T style={{ fontFamily: FONT.judul, fontSize: 18, lineHeight: 21, color: W.kuning }}>{t('imt')}</T>
              </View>
            </View>
          </BouncyTap>
          <View style={{ width: 6 }} />
          <StreakChip onTap={onStreak} />
        </View>
        <View style={{ height: 8 }} />
        {bar('E', W.kuning, rasio(a.energi, k?.energi), false)}
        <View style={{ height: 8 }} />
        {bar('P', W.pink, rasio(a.protein, k?.protein), false)}
      </View>
    </View>
  );
};

export const StreakChip = ({ onTap }: { onTap: () => void }) => {
  const [streak, setStreak] = useState<StreakStatus>({
    aktif: false,
    hari: 0,
    terbaik: 0,
    sudahHariIni: false,
    bisaPulihkan: false,
    terakhir: null,
  });
  useEffect(() => {
    let aktif = true;
    pingStreak().then((s) => {
      if (aktif) setStreak(s);
      sinkronkanPengingatStreak(s).catch(() => {});
    });
    return () => {
      aktif = false;
    };
  }, []);
  return (
    <BouncyTap onTap={onTap}>
      <View
        style={{
          height: 34,
          minWidth: 48,
          paddingHorizontal: 7,
          borderRadius: 17,
          backgroundColor: streak.aktif ? W.merah : 'rgba(0,0,0,0.26)',
          borderWidth: 1.5,
          borderColor: streak.aktif ? W.kuning : 'rgba(255,255,255,0.54)',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialIcons name="local-fire-department" size={20} color={streak.aktif ? W.kuning : 'rgba(255,255,255,0.7)'} />
        <View style={{ width: 2 }} />
        <T style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 12 }}>{streak.hari}</T>
      </View>
    </BouncyTap>
  );
};
