import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';

import { FOTO_MAKANAN, GAMBAR } from '../assets';
import { useApp } from '../context';
import { t } from '../i18n';
import { daftarInformasi, daftarOlahraga, daftarQuest, catatOlahraga, catatQuest, isiInformasi, judulInformasi, judulQuest, klaimQuest, namaOlahraga } from '../services/aktivitas';
import { antre } from '../services/api';
import { authState, logout, ubahProfil } from '../services/auth';
import { bahasaState, gantiBahasa } from '../services/bahasa';
import { daftarMakanan, namaMakanan, simpanMakanan } from '../services/beranda';
import { ambilStreak, leaderboard, pulihkanStreak } from '../services/gamifikasi';
import { SEHARI } from '../services/pramuat';
import { sinkronkanPengingatStreak } from '../services/pengingat';
import { riwayatSurvei } from '../services/survei';
import { beliItem, daftarToko, namaItem, pakaiItem } from '../services/toko';
import { FONT, W, formatKoin, hex, judul, statusColor } from '../theme';
import type { BerandaModel, HasilMakan, Informasi, ItemToko, JenisMakan, Leaderboard, Makanan, Olahraga, Quest, StreakStatus, SurveiModel } from '../types';
import { Bendera, BouncyTap, IkonNama, Input, IsianPill, T, Tombol, TombolGaris, TombolTeks } from '../ui';
import { KartuPerkembangan, MuatData, PanelKerangka, SpinnerTengah } from '../widgets';
import { PratinjauBaju } from '../zimo';
import { KotakDialog } from '../context';
import { PengingatPanel } from './pengingat';
import { DuniaPanel } from './dunia';
import { KATEGORI, SuapiPanel } from './suapi';

// Jenis makan default berdasarkan jam sekarang
export const jenisMakanSekarang = (): JenisMakan => {
  const jam = new Date().getHours();
  if (jam >= 5 && jam < 10) return 'sarapan';
  return (jam >= 11 && jam < 15) || (jam >= 18 && jam < 21) ? 'berat' : 'camilan';
};

const barisNilai = (label: string, nilai: string, isi?: React.ReactNode) => (
  <View key={label} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
    <View style={{ width: 92 }}>
      <T style={{ color: W.hijauTua, fontWeight: '700', fontSize: 13 }}>{label}</T>
    </View>
    <T style={{ fontWeight: '700' }}>{':  '}</T>
    {isi ?? <T style={{ fontWeight: '700', fontSize: 13 }}>{nilai}</T>}
  </View>
);

const GrafikImt = ({ data, lebar, tinggi }: { data: SurveiModel[]; lebar: number; tinggi: number }) => {
  if (data.length === 0 || lebar <= 0) return null;
  const nilai = data.map((d) => d.imt);
  const minimum = Math.min(...nilai);
  const maksimum = Math.max(...nilai);
  const bawah = Math.min(18, Math.max(10, minimum - 2));
  const atas = Math.max(26, Math.min(45, maksimum + 2));
  const kiri = 8;
  const kanan = Math.max(kiri + 1, lebar - 8);
  const atasGrafik = 12;
  const bawahGrafik = Math.max(atasGrafik + 1, tinggi - 18);
  const tinggiGrafik = bawahGrafik - atasGrafik;
  const y = (v: number) => bawahGrafik - Math.min(1, Math.max(0, (v - bawah) / (atas - bawah))) * tinggiGrafik;
  const x = (i: number) => (data.length === 1 ? (kiri + kanan) / 2 : kiri + (i / (data.length - 1)) * (kanan - kiri));
  const d = data.map((s, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(nilai[i])}`).join(' ');
  const y24 = y(24.9);
  const y18 = y(18.5);
  return (
    <Svg width={lebar} height={tinggi}>
      <Rect x={kiri} y={Math.min(y24, y18)} width={kanan - kiri} height={Math.abs(y18 - y24)} fill={W.hijau} fillOpacity={0.18} />
      <Path d={d} stroke={W.biru} strokeWidth={3} fill="none" strokeLinejoin="round" />
      {data.map((s, i) => (
        <Circle key={`t-${i}`} cx={x(i)} cy={y(nilai[i])} r={5} fill={statusColor(s.status)} />
      ))}
      {data.map((s, i) => {
        const lebarLabel = String(nilai[i]).length * 6 + 2;
        const dx = Math.min(Math.max(x(i) - lebarLabel / 2, kiri), Math.max(kiri, kanan - lebarLabel));
        const dy = Math.min(Math.max(y(nilai[i]) - 18, 0), Math.max(0, tinggi - 12));
        return (
          <SvgText key={`l-${i}`} x={dx + lebarLabel / 2} y={dy + 10} fontSize={10} fontWeight="700" fill={W.teks} textAnchor="middle">
            {String(nilai[i])}
          </SvgText>
        );
      })}
    </Svg>
  );
};

// ---------- IMT ----------
export const ImtPanel = ({ data }: { data: BerandaModel }) => {
  const { tutupPanel, push } = useApp();
  const s = data.survei;
  const [ukuran, setUkuran] = useState({ w: 0, h: 0 });

  const kartuUtama = (sv: SurveiModel) => {
    const k = sv.kebutuhan;
    const baris = (label: string, nilai: string, isi?: React.ReactNode) => barisNilai(label, nilai, isi);
    return (
      <View style={{ padding: 18, backgroundColor: '#FFFFFF', borderRadius: 26 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 74, height: 74, borderRadius: 22, backgroundColor: W.kuning, borderWidth: 3, borderColor: W.biru, overflow: 'hidden' }}>
            <Image source={GAMBAR.zimo_normal} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          </View>
          <View style={{ width: 14 }} />
          <T style={{ ...judul(48), color: W.teks }}>Zimo</T>
        </View>
        <View style={{ height: 12 }} />
        {baris(t('umur'), `${sv.usia} ${t('tahun')}`)}
        {baris(t('tinggi'), `${sv.tinggi} cm`)}
        {baris(t('berat_label'), `${sv.berat.toFixed(sv.berat % 1 === 0 ? 0 : 1)} kg`)}
        {baris(t('ideal'), `${sv.ideal} kg`)}
        {baris(t('imt'), `${sv.imt}`)}
        {baris(
          t('status_gizi'),
          '',
          <View style={{ paddingHorizontal: 10, paddingVertical: 2, backgroundColor: statusColor(sv.status), borderRadius: 6 }}>
            <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 11 }}>{t(`status_${sv.status}`)}</T>
          </View>,
        )}
        <View style={{ height: 10 }} />
        <View style={{ paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#00708F', borderRadius: 6 }}>
          <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>{t('kebutuhan_diet')}</T>
        </View>
        <View style={{ height: 6 }} />
        {[
          [t('energi'), k.energi],
          [t('protein'), k.protein],
          [t('lemak'), k.lemak],
          [t('karbo'), k.karbo],
        ].map(([label, nilai]) => (
          <View key={String(label)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 2 }}>
            <T style={{ color: '#00708F', fontWeight: '900' }}>{'•  '}</T>
            <View style={{ width: 104 }}>
              <T style={{ color: '#00708F', fontWeight: '700', fontSize: 13 }}>{label as string}</T>
            </View>
            <T style={{ fontWeight: '700', fontSize: 13 }}>{String(nilai)}</T>
          </View>
        ))}
      </View>
    );
  };

  const perkembangan = (riwayat: SurveiModel[]) => {
    if (riwayat.length < 2) {
      return (
        <View style={{ padding: 16, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 20 }}>
          <T style={{ fontSize: 12, fontWeight: '600' }}>{t('belum_ada_perkembangan')}</T>
        </View>
      );
    }
    const urut = [...riwayat].reverse();
    return (
      <View>
        <T style={{ color: W.hijauTua, fontWeight: '800', fontSize: 14 }}>{t('grafik_imt')}</T>
        <View style={{ height: 6 }} />
        <View
          style={{ height: 150, paddingLeft: 8, paddingRight: 12, paddingTop: 12, paddingBottom: 8, backgroundColor: '#FFFFFF', borderRadius: 20 }}
          onLayout={(e) => setUkuran({ w: e.nativeEvent.layout.width - 20, h: e.nativeEvent.layout.height - 20 })}
        >
          <GrafikImt data={urut} lebar={ukuran.w} tinggi={ukuran.h} />
        </View>
        <View style={{ height: 12 }} />
        <KartuPerkembangan baru={riwayat[0]} lama={riwayat[1]} />
      </View>
    );
  };

  return (
    <PanelKerangka
      warna={W.panelImt}
      warnaLencana={W.biru}
      warnaLabel={W.hijauTua}
      warnaTeksLabel="#FFFFFF"
      warnaPanah={W.biru}
      ikon="monitor-weight"
      judul={t('imt_judul')}
    >
      {s == null ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <T>{t('belum_survei')}</T>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24 }}>
          {kartuUtama(s)}
          <View style={{ height: 14 }} />
          <MuatData<SurveiModel[]> kunci="riwayat_survei" ambil={riwayatSurvei} builder={(riwayat) => perkembangan(riwayat)} />
          <View style={{ height: 14 }} />
          <View style={{ alignItems: 'center' }}>
            {!data.perluSurvei ? (
              <T style={{ marginBottom: 8, fontWeight: '600', fontSize: 12 }}>
                {t('survei_berikutnya', { n: String(data.intervalSurvei - s.hariLalu) })}
              </T>
            ) : null}
            <Tombol
              warna={data.perluSurvei ? W.hijau : W.biru}
              onTap={() => {
                tutupPanel();
                push('survei', s);
              }}
            >
              {t('isi_survei_ulang')}
            </Tombol>
          </View>
        </ScrollView>
      )}
    </PanelKerangka>
  );
};

// ---------- Streak & Leaderboard ----------
export const StreakPanel = () => {
  const { showSnack, bukaPanel } = useApp();
  const [hasil, setHasil] = useState<StreakStatus | null>(null);
  const [memulihkan, setMemulihkan] = useState(false);
  const [kunci, setKunci] = useState(0);

  const pulihkan = async () => {
    setMemulihkan(true);
    const h = await pulihkanStreak();
    setMemulihkan(false);
    if (h != null) {
      setHasil(h);
      setKunci((k) => k + 1);
      sinkronkanPengingatStreak(h).catch(() => {});
    } else showSnack(t('streak_gagal_pulih'));
  };

  const ambil = () => (hasil != null && kunci > 0 ? Promise.resolve(hasil) : ambilStreak());

  return (
    <PanelKerangka
      warna="#284A74"
      warnaLencana={W.merah}
      warnaIkon={W.kuning}
      warnaLabel={W.kuning}
      warnaTeksLabel={W.merahTua}
      ikon="local-fire-department"
      judul={t('streak_judul')}
    >
      <MuatData<StreakStatus>
        key={kunci}
        kunci="streak"
        basi={() => null}
        ambil={ambil}
        warnaLoading="#FFFFFF"
        builder={(streak) => (
          <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 24 }}>
            <View
              style={{
                paddingLeft: 18,
                paddingRight: 18,
                paddingTop: 14,
                paddingBottom: 16,
                borderRadius: 28,
                borderWidth: 2,
                borderColor: W.kuning,
                overflow: 'hidden',
              }}
            >
              <LinearGradient colors={['#416D9C', '#203B60']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 88, height: 88, alignItems: 'center', justifyContent: 'center' }}>
                  <MaterialIcons name="local-fire-department" size={82} color={streak.aktif ? W.merah : 'rgba(255,255,255,0.24)'} />
                  <T style={{ ...judul(24, '#FFFFFF'), position: 'absolute' }}>{String(streak.hari)}</T>
                </View>
                <View style={{ width: 12 }} />
                <View style={{ flex: 1 }}>
                  <T style={judul(22, W.kuning)}>{t(streak.aktif ? 'streak_aktif' : 'streak_padam')}</T>
                  <View style={{ height: 4 }} />
                  <T style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>
                    {`${t('streak_terbaik')}: ${streak.terbaik} ${t('hari')}`}
                  </T>
                </View>
                <View style={{ width: 4 }} />
                <View style={{ height: 82, justifyContent: 'flex-end' }}>
                  <Image source={GAMBAR.zimo_semangat} style={{ height: 78, width: 60 }} resizeMode="contain" />
                </View>
              </View>
            </View>
            <View style={{ height: 14 }} />
            <View style={{ padding: 14, backgroundColor: '#FFFFFF', borderRadius: 18, flexDirection: 'row', alignItems: 'flex-start' }}>
              <MaterialIcons name={streak.aktif ? 'notifications-active' : 'notifications-none'} color={W.merah} size={24} />
              <View style={{ width: 10 }} />
              <T style={{ flex: 1, fontSize: 12, lineHeight: 17.4, fontWeight: '600' }}>
                {t(streak.aktif ? 'streak_pesan_aktif' : 'streak_pesan_padam')}
              </T>
            </View>
            <View style={{ height: 14 }} />
            {streak.bisaPulihkan ? (
              <Tombol warna={W.merah} onTap={memulihkan ? undefined : pulihkan} loading={memulihkan} ikon="restart-alt" style={{ alignSelf: 'stretch' }}>
                {t('streak_pulihkan')}
              </Tombol>
            ) : null}
            <View style={{ height: 12 }} />
            <Tombol
              warna="#FFFFFF"
              warnaTeks="#284A74"
              onTap={() => bukaPanel(<PengingatPanel />)}
              ikon="notifications-active"
              style={{ alignSelf: 'stretch' }}
            >
              {t('streak_atur_pengingat')}
            </Tombol>
            <View style={{ height: 12 }} />
            <BouncyTap onTap={() => bukaPanel(<LeaderboardPanel />)}>
              <View style={{ padding: 16, backgroundColor: W.kuning, borderRadius: 22, flexDirection: 'row', alignItems: 'center' }}>
                <MaterialIcons name="emoji-events" color={W.merahTua} size={32} />
                <View style={{ width: 12 }} />
                <T style={{ flex: 1, color: W.merahTua, fontWeight: '800' }}>{t('lihat_leaderboard')}</T>
                <MaterialIcons name="chevron-right" color={W.merahTua} />
              </View>
            </BouncyTap>
          </ScrollView>
        )}
      />
    </PanelKerangka>
  );
};

const BarGizi = ({ label, nilai, target, warna }: { label: string; nilai: number; target: number; warna: string }) => {
  const persen = target > 0 ? Math.max(0, Math.min(1, nilai / target)) : 0;
  return (
    <View style={{ marginBottom: 9 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 3 }}>
        <T style={{ flex: 1, color: '#FFFFFF', fontWeight: '700', fontSize: 11.5 }}>{label}</T>
        <T style={{ color: 'rgba(255,255,255,0.82)', fontWeight: '700', fontSize: 10.5 }}>{`${Math.round(nilai)} / ${Math.round(target)}`}</T>
      </View>
      <View style={{ height: 7, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' }}>
        <View style={{ width: `${persen * 100}%`, height: '100%', borderRadius: 99, backgroundColor: warna }} />
      </View>
    </View>
  );
};

export const LeaderboardPanel = ({ data }: { data?: BerandaModel }) => (
  <PanelKerangka
    warna="#4B3B78"
    warnaLencana={W.kuning}
    warnaIkon={W.merahTua}
    warnaLabel={W.kuning}
    warnaTeksLabel={W.merahTua}
    ikon="emoji-events"
    judul={t('leaderboard')}
  >
    <MuatData<Leaderboard>
      kunci="leaderboard"
      ambil={leaderboard}
      warnaLoading="#FFFFFF"
      builder={(hasil) => (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24 }}>
          {data?.survei ? (
            <>
              <View style={{ padding: 14, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                  <MaterialIcons name="monitor-heart" size={20} color={W.kuning} />
                  <View style={{ width: 7 }} />
                  <T style={{ flex: 1, color: '#FFFFFF', fontWeight: '900', fontSize: 13.5 }}>{t('gizi_harian')}</T>
                </View>
                <T style={{ color: 'rgba(255,255,255,0.78)', fontSize: 10.5, fontWeight: '600', lineHeight: 14.5, marginBottom: 10 }}>{t('gizi_harian_sub')}</T>
                <BarGizi label={t('energi')} nilai={data.asupan.energi} target={data.survei.kebutuhan.energi} warna={W.kuning} />
                <BarGizi label={t('protein')} nilai={data.asupan.protein} target={data.survei.kebutuhan.protein} warna={W.limau} />
                <BarGizi label={t('lemak')} nilai={data.asupan.lemak} target={data.survei.kebutuhan.lemak} warna={W.oranye} />
                <BarGizi label={t('karbo')} nilai={data.asupan.karbo} target={data.survei.kebutuhan.karbo} warna={W.biru} />
              </View>
            </>
          ) : null}
          {hasil.offline ? (
            <View style={{ padding: 14, backgroundColor: 'rgba(255,230,0,0.92)', borderRadius: 20 }}>
              <T style={{ color: W.merahTua, fontWeight: '800', fontSize: 12, textAlign: 'center', lineHeight: 16.2 }}>{t('leaderboard_offline')}</T>
            </View>
          ) : (
            <View style={{ padding: 14, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 20 }}>
              <T style={{ color: '#FFFFFF', fontWeight: '800', textAlign: 'center' }}>{t('peringkat_saya', { n: String(hasil.peringkatSaya) })}</T>
            </View>
          )}
          <View style={{ height: 12 }} />
          {hasil.data.map((e) => {
            const warna = e.peringkat === 1 ? W.kuning : e.peringkat === 2 ? '#E2E7F0' : e.peringkat === 3 ? '#E7AF79' : '#FFFFFF';
            return (
              <View
                key={e.peringkat}
                style={{
                  marginBottom: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 16,
                  backgroundColor: e.saya ? W.limau : '#FFFFFF',
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <View style={{ width: 30 }}>
                  <T style={{ textAlign: 'center', color: e.peringkat <= 3 ? warna : W.abuTua, fontWeight: '900', fontSize: 17 }}>{e.peringkat}</T>
                </View>
                <View style={{ width: 8 }} />
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: warna, alignItems: 'center', justifyContent: 'center' }}>
                  <T style={{ color: W.teks, fontWeight: '900' }}>{e.namaKarakter.slice(0, 1).toUpperCase()}</T>
                </View>
                <View style={{ width: 10 }} />
                <T style={{ flex: 1, fontWeight: '800', fontSize: 13 }} numberOfLines={1}>
                  {e.namaKarakter}
                </T>
                <T style={{ color: W.hijauTua, fontWeight: '900' }}>{String(e.poin)}</T>
              </View>
            );
          })}
        </ScrollView>
      )}
    />
  </PanelKerangka>
);

// ---------- Informasi ----------
export const InformasiPanel = () => {
  const { width } = useWindowDimensions();
  const [buka, setBuka] = useState<Informasi | null>(null);
  const [tebakan, setTebakan] = useState<boolean | null>(null);
  const itemW = (width - 36 - 12) / 2;
  const itemH = itemW / 0.95;

  const pilih = (fakta: boolean, label: string, warna: string) => (
    <BouncyTap onTap={() => setTebakan(fakta)} style={{ flex: 1 }}>
      <View style={{ height: 150, alignItems: 'center', justifyContent: 'center', backgroundColor: warna, borderRadius: 22, elevation: 4, shadowColor: '#000', shadowOpacity: 0.26, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } }}>
        <T style={judul(30, '#FFFFFF')}>{label}</T>
      </View>
    </BouncyTap>
  );

  const detail = (i: Informasi) => (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24 }}>
      <T style={{ ...judul(tebakan == null ? 24 : 22, '#FFFFFF'), textAlign: tebakan == null ? 'center' : 'left' }}>{judulInformasi(i)}</T>
      <View style={{ height: 24 }} />
      {tebakan == null ? (
        <>
          <T style={{ color: '#FFFFFF', fontWeight: '700', textAlign: 'center' }}>{t('tebak')}</T>
          <View style={{ height: 14 }} />
          <View style={{ flexDirection: 'row' }}>
            {pilih(true, t('fakta'), '#3FA2FF')}
            <View style={{ width: 16 }} />
            {pilih(false, t('hoaks'), '#FF4D4D')}
          </View>
        </>
      ) : (
        <>
          <View style={{ alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, backgroundColor: i.fakta ? '#3FA2FF' : '#FF4D4D' }}>
            <T style={{ color: '#FFFFFF', fontWeight: '800' }}>{`${t(tebakan === i.fakta ? 'tebakan_benar' : 'tebakan_salah')}  ·  ${t(i.fakta ? 'fakta' : 'hoaks')}`}</T>
          </View>
          <View style={{ height: 14 }} />
          <T style={{ fontSize: 13.5, lineHeight: 21.6, fontWeight: '500' }}>{isiInformasi(i)}</T>
          <View style={{ height: 18 }} />
          <Pressable onPress={() => setBuka(null)} style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8 }}>
            <T style={{ color: '#FFFFFF', fontWeight: '700' }}>{t('kembali_daftar')}</T>
          </Pressable>
        </>
      )}
    </ScrollView>
  );

  return (
    <PanelKerangka
      warna={W.hijau}
      warnaLencana={W.kuning}
      warnaIkon={W.biru}
      warnaLabel={W.biru}
      warnaTeksLabel="#FFFFFF"
      ikon="menu-book"
      judul={t('informasi')}
    >
      {buka == null ? (
        <MuatData<Informasi[]>
          kunci="informasi"
          segar={SEHARI}
          ambil={daftarInformasi}
          warnaLoading="#FFFFFF"
          builder={(daftar) => (
            <View style={{ flex: 1 }}>
              <View style={{ marginHorizontal: 18, marginBottom: 8, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 18, flexDirection: 'row', alignItems: 'center' }}>
                <MaterialIcons name="lightbulb" color={W.kuning} />
                <View style={{ width: 8 }} />
                <T style={{ flex: 1, color: '#FFFFFF', fontSize: 11.5, fontWeight: '600' }}>{t('informasi_subjudul')}</T>
              </View>
              <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 22 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                  {daftar.map((it) => (
                    <BouncyTap key={it.id} onTap={() => { setBuka(it); setTebakan(null); }} style={{ width: itemW, height: itemH, marginBottom: 14 }}>
                      <View style={{ flex: 1, alignItems: 'center' }}>
                        <View style={{ flex: 1, alignSelf: 'stretch', backgroundColor: '#FFFFFF', borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
                          <T style={{ fontSize: 52 }}>{it.ikon}</T>
                        </View>
                        <View style={{ height: 4 }} />
                        <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 11, lineHeight: 13.75, textAlign: 'center' }} numberOfLines={2}>
                          {judulInformasi(it)}
                        </T>
                      </View>
                    </BouncyTap>
                  ))}
                </View>
              </ScrollView>
            </View>
          )}
        />
      ) : (
        detail(buka)
      )}
    </PanelKerangka>
  );
};

// ---------- Olahraga ----------
const IKON_OLAHRAGA: Record<string, IkonNama> = {
  directions_walk: 'directions-walk',
  directions_run: 'directions-run',
  directions_bike: 'directions-bike',
  pool: 'pool',
  sports_tennis: 'sports-tennis',
  sports_gymnastics: 'sports-gymnastics',
  fitness_center: 'fitness-center',
  self_improvement: 'self-improvement',
  sports_martial_arts: 'sports-martial-arts',
};

const DialogDurasi = ({ nama }: { nama: string }) => {
  const { tutupDialog } = useApp();
  const [menit, setMenit] = useState('30');
  return (
    <View style={{ backgroundColor: '#FFFFFF', borderRadius: 24, padding: 24 }}>
      <T style={{ fontSize: 20, fontWeight: '600', color: W.teks }}>{nama}</T>
      <View style={{ height: 16 }} />
      <T style={{ fontSize: 12, color: W.abuTua, marginBottom: 4 }}>{t('durasi')}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: W.abu, paddingVertical: 6 }}>
        <TextInput
          value={menit}
          onChangeText={setMenit}
          keyboardType="number-pad"
          autoFocus
          style={{ flex: 1, fontFamily: FONT.med, fontSize: 16, color: W.teks, paddingVertical: 4 }}
        />
        <T style={{ color: W.abuTua, fontSize: 14 }}>{t('menit')}</T>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 20 }}>
        <TombolTeks onTap={() => tutupDialog(undefined)}>{t('batal')}</TombolTeks>
        <TombolTeks onTap={() => tutupDialog(parseInt(menit, 10) || 0)}>{t('catat')}</TombolTeks>
      </View>
    </View>
  );
};

export const OlahragaPanel = () => {
  const { width } = useWindowDimensions();
  const { showDialog, tutupDialog } = useApp();
  const itemW = (width - 44 - 24) / 3;
  const itemH = itemW / 0.85;

  const catat = async (o: Olahraga) => {
    const lama = await showDialog<number>(<DialogDurasi nama={namaOlahraga(o)} />);
    if (lama == null) return;
    const hasil = await catatOlahraga(o.id, lama);
    const teks = hasil.error ?? t('olahraga_hasil', { k: String(hasil.kalori), n: String(hasil.koin) });
    showDialog(
      <KotakDialog
        ikon={hasil.error == null ? '🔥' : '⚠️'}
        isi={teks}
        aksi={[{ teks: 'OK', onTap: () => tutupDialog() }]}
      />,
    );
  };

  return (
    <PanelKerangka
      warna={W.hijau}
      warnaLencana={W.kuning}
      warnaIkon={W.biru}
      warnaLabel={W.biru}
      warnaTeksLabel="#FFFFFF"
      ikon="fitness-center"
      judul={t('olahraga')}
    >
      <MuatData<Olahraga[]>
        kunci="olahraga"
        segar={SEHARI}
        ambil={daftarOlahraga}
        warnaLoading="#FFFFFF"
        builder={(daftar) => (
          <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 8, paddingBottom: 22 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
              {daftar.map((o) => (
                <BouncyTap key={o.id} onTap={() => catat(o)} style={{ width: itemW, height: itemH, marginBottom: 14 }}>
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <View style={{ flex: 1, alignSelf: 'stretch', backgroundColor: '#76942E', borderRadius: 18, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                      <MaterialIcons name={IKON_OLAHRAGA[o.ikon] ?? 'sports'} size={46} color="#FFFFFF" />
                    </View>
                    <View style={{ height: 4 }} />
                    <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 11.5 }} numberOfLines={1}>
                      {namaOlahraga(o)}
                    </T>
                  </View>
                </BouncyTap>
              ))}
            </View>
          </ScrollView>
        )}
      />
    </PanelKerangka>
  );
};

// ---------- Quest ----------
const KartuQuest = ({ quest, kirim, ubah }: { quest: Quest; kirim: (kerja: () => Promise<unknown>) => void; ubah: (fn: (daftar: Quest[]) => Quest[]) => void }) => {
  const { showSnack } = useApp();
  const ganti = (isi: Partial<Quest>) => ubah((daftar) => daftar.map((q) => (q.id === quest.id ? { ...q, ...isi } : q)));
  const bisaKlaim = quest.progres >= quest.target && !quest.diklaim;
  const klaim = () => {
    ganti({ diklaim: true });
    kirim(async () => {
      const koin = await klaimQuest(quest.id);
      if (koin != null) showSnack(`🪙 ${t('dapat_koin', { n: String(koin) })}`);
    });
  };
  return (
    <View style={{ paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#FFFFFF', borderRadius: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T style={{ flex: 1, fontWeight: '600', fontSize: 13 }}>{judulQuest(quest)}</T>
        {quest.manual && quest.progres < quest.target ? (
          <Pressable
            hitSlop={6}
            onPress={() => {
              ganti({ progres: quest.progres + 1 });
              kirim(() => catatQuest(quest.kode));
            }}
            style={{ paddingHorizontal: 4, paddingVertical: 2 }}
          >
            <MaterialIcons name="add-circle" color={W.biru} size={28} />
          </Pressable>
        ) : null}
        <BouncyTap onTap={bisaKlaim ? klaim : undefined}>
          <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: bisaKlaim ? W.hijau : W.abu }}>
            <T style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>{quest.diklaim ? t('diklaim') : `${t('klaim')} 🪙${quest.hadiah}`}</T>
          </View>
        </BouncyTap>
      </View>
      <View style={{ height: 8 }} />
      <View style={{ height: 18, borderRadius: 10, backgroundColor: '#EEEEEE', overflow: 'hidden', justifyContent: 'center' }}>
        <View style={{ width: `${Math.min(100, Math.max(0, (quest.progres / Math.max(1, quest.target)) * 100))}%`, height: '100%', backgroundColor: W.kuning, borderRadius: 10 }} />
        <T style={{ position: 'absolute', alignSelf: 'center', fontSize: 10, fontWeight: '800', color: W.abuTua }}>{`${quest.progres} / ${quest.target}`}</T>
      </View>
    </View>
  );
};

// Kirim perubahan satu per satu, muat ulang sekali setelah yang terakhir selesai
const useKirim = () => {
  const tertunda = useRef(0);
  return (kerja: () => Promise<unknown>, muatUlang: () => Promise<void>) => {
    tertunda.current++;
    antre(kerja)
      .catch(() => {})
      .then(() => {
        if (--tertunda.current === 0) muatUlang();
      });
  };
};

export const QuestPanel = () => {
  const kirim = useKirim();
  return (
  <PanelKerangka
    warna={W.biru}
    warnaLencana={W.kuning}
    warnaIkon={W.hijauTua}
    warnaLabel={W.kuning}
    warnaTeksLabel={W.hijauTua}
    warnaPanah={W.kuning}
    ikon="assignment"
    judul={t('quest_harian')}
  >
    <MuatData<Quest[]>
      kunci="quest"
      basi={() => null}
      ambil={daftarQuest}
      warnaLoading="#FFFFFF"
      builder={(daftar, muatUlang, ubah) => (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 4, paddingBottom: 22 }}>
          {daftar.map((q) => (
            <View key={q.id} style={{ marginBottom: 12 }}>
              <KartuQuest quest={q} kirim={(kerja) => kirim(kerja, muatUlang)} ubah={ubah} />
            </View>
          ))}
        </ScrollView>
      )}
    />
  </PanelKerangka>
  );
};

// ---------- Toko ----------
const KartuItem = ({
  item,
  tinggi,
  kirim,
  ubah,
}: {
  item: ItemToko;
  tinggi: number;
  kirim: (kerja: () => Promise<unknown>) => void;
  ubah: (fn: (daftar: ItemToko[]) => ItemToko[]) => void;
}) => {
  const { showSnack, showDialog, tutupDialog } = useApp();
  const latar = item.jenis === 'latar';
  const warna = latar ? item.warna.split(',').filter(Boolean).map(hex) : null;
  // Aturan sama dengan server: satu latar, satu baju per posisi
  const pakai = (nilai: boolean) => {
    ubah((daftar) =>
      daftar.map((x) => {
        if (x.id === item.id) return { ...x, dimiliki: true, dipakai: nilai };
        const sama = x.jenis === item.jenis && (item.jenis === 'latar' || x.posisi === item.posisi);
        return nilai && sama ? { ...x, dipakai: false } : x;
      }),
    );
    kirim(async () => {
      const error = await pakaiItem(item.id, nilai);
      if (error != null) showSnack(error);
    });
  };
  const ketuk = async () => {
    if (item.dimiliki) return pakai(!item.dipakai);
    const beli = await showDialog<boolean>(
      <KotakDialog
        judul={namaItem(item)}
        isi={t('konfirmasi_beli', { h: formatKoin(item.harga), k: formatKoin(authState.user?.koin ?? 0) })}
        aksi={[
          { teks: t('batal'), onTap: () => tutupDialog(false) },
          { teks: t('beli'), onTap: () => tutupDialog(true) },
        ]}
      />,
    );
    if (beli !== true) return;
    const error = await beliItem(item.id);
    if (error != null) return showSnack(error === 'Koin tidak cukup' ? t('koin_kurang') : error);
    pakai(true);
  };
  return (
    <BouncyTap onTap={ketuk} style={{ height: tinggi }}>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <View
          style={{
            flex: 1,
            alignSelf: 'stretch',
            borderRadius: 18,
            borderWidth: item.dipakai ? 4 : 3,
            borderColor: item.dipakai ? W.kuning : '#FFFFFF',
            overflow: 'hidden',
            backgroundColor: warna == null ? '#76942E' : undefined,
            justifyContent: 'flex-end',
          }}
        >
          {warna != null ? (
            <LinearGradient colors={warna as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
          ) : null}
          {latar ? (
            <MaterialIcons name="terrain" color="rgba(255,255,255,0.7)" size={54} style={{ alignSelf: 'center', marginBottom: 2 }} />
          ) : (
            <View style={{ flex: 1, borderRadius: 14, overflow: 'hidden' }}>
              <PratinjauBaju kode={item.kode} posisi={item.posisi} />
            </View>
          )}
        </View>
        <View style={{ height: 3 }} />
        <T style={{ color: '#FFFFFF', fontSize: 10.5, fontWeight: '600', textAlign: 'center' }} numberOfLines={1}>
          {namaItem(item)}
        </T>
        {item.dimiliki ? (
          <T style={{ color: item.dipakai ? W.kuning : '#FFFFFF', fontWeight: '800', fontSize: 11 }}>{t(item.dipakai ? 'dipakai' : 'dimiliki')}</T>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name="monetization-on" color={W.kuning} size={14} />
            <View style={{ width: 2 }} />
            <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 11 }}>{formatKoin(item.harga)}</T>
          </View>
        )}
      </View>
    </BouncyTap>
  );
};

export const TokoPanel = ({ jenis }: { jenis: string }) => {
  const { width } = useWindowDimensions();
  const kirim = useKirim();
  const baju = jenis === 'baju';
  const itemW = (width - 40 - 20) / 3;
  const itemH = itemW / 0.72;
  return (
    <PanelKerangka
      warna={W.hijau}
      warnaLencana={W.kuning}
      warnaIkon={W.biru}
      warnaLabel={W.biru}
      warnaTeksLabel="#FFFFFF"
      ikon={baju ? 'checkroom' : 'storefront'}
      judul={t(baju ? 'baju' : 'toko')}
    >
      <MuatData<ItemToko[]>
        kunci={`toko_${jenis}`}
        ambil={() => daftarToko(jenis)}
        warnaLoading="#FFFFFF"
        builder={(daftar, muatUlang, ubah) => (
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 22 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
              {daftar.map((it) => (
                <View key={it.id} style={{ width: itemW, height: itemH, marginBottom: 12 }}>
                  <KartuItem item={it} tinggi={itemH} kirim={(kerja) => kirim(kerja, muatUlang)} ubah={ubah} />
                </View>
              ))}
            </View>
          </ScrollView>
        )}
      />
    </PanelKerangka>
  );
};

// ---------- Pengaturan ----------
export const PengaturanPanel = ({ data }: { data: BerandaModel }) => {
  const { bukaPanel, tutupPanel, go, showSnack, showDialog, tutupDialog } = useApp();
  const cNama = useRef({ text: data.user.nama }).current;
  const cEmail = useRef({ text: data.user.email }).current;
  const cKarakter = useRef({ text: data.user.namaKarakter }).current;
  const cLama = useRef({ text: '' }).current;
  const cBaru = useRef({ text: '' }).current;
  const cUlang = useRef({ text: '' }).current;
  const [, setR] = useState(0);
  const [loadingProfil, setLoadingProfil] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);
  const [pesanProfil, setPesanProfil] = useState<{ teks: string; ok: boolean } | null>(null);
  const [pesanPassword, setPesanPassword] = useState<{ teks: string; ok: boolean } | null>(null);

  const simpanProfil = async () => {
    if (cNama.text.trim().length === 0 || cEmail.text.trim().length === 0) return setPesanProfil({ teks: t('nama_wajib'), ok: false });
    if (cKarakter.text.trim().length === 0) return setPesanProfil({ teks: t('nama_karakter_wajib'), ok: false });
    setLoadingProfil(true);
    const error = await ubahProfil({ nama: cNama.text.trim(), email: cEmail.text.trim(), namaKarakter: cKarakter.text.trim() });
    setLoadingProfil(false);
    setPesanProfil({ teks: error ?? t('profil_diperbarui'), ok: error == null });
  };

  const ubahPassword = async () => {
    const perluLama = data.user.punyaPassword;
    if (cBaru.text.length === 0 || (perluLama && cLama.text.length === 0)) return setPesanPassword({ teks: t('isi_semua'), ok: false });
    if (cBaru.text.length < 8) return setPesanPassword({ teks: t('password_pendek'), ok: false });
    if (cBaru.text !== cUlang.text) return setPesanPassword({ teks: t('password_tidak_sama'), ok: false });
    setLoadingPassword(true);
    const error = await ubahProfil({ passwordLama: cLama.text, passwordBaru: cBaru.text });
    setLoadingPassword(false);
    setPesanPassword({ teks: error ?? t('password_diubah'), ok: error == null });
    if (error == null) {
      cLama.text = '';
      cBaru.text = '';
      cUlang.text = '';
      setR((v) => v + 1);
    }
  };

  const keluar = async () => {
    const yakin = await showDialog<boolean>(
      <KotakDialog
        judul={t('keluar')}
        isi={t('keluar_tanya')}
        aksi={[
          { teks: t('batal'), onTap: () => tutupDialog(false) },
          { teks: t('keluar'), onTap: () => tutupDialog(true) },
        ]}
      />,
    );
    if (yakin !== true) return;
    await logout();
    tutupPanel();
    go('login');
  };

  const pilihBahasa = (kode: 'id' | 'en') => {
    tutupPanel();
    gantiBahasa(kode);
  };

  const judulBagian = (teks: string) => (
    <View style={{ paddingTop: 22, paddingBottom: 8 }}>
      <T style={judul(20, W.biru)}>{teks}</T>
    </View>
  );
  const label = (teks: string) => (
    <View style={{ paddingTop: 8, paddingBottom: 4, paddingLeft: 6 }}>
      <T style={{ fontWeight: '700', fontSize: 12.5 }}>{teks}</T>
    </View>
  );
  const info = (p: { teks: string; ok: boolean } | null) =>
    p == null ? (
      <View style={{ height: 4 }} />
    ) : (
      <View style={{ paddingTop: 8 }}>
        <T style={{ color: p.ok ? W.hijauTua : W.merahTua, fontWeight: '700', fontSize: 12.5, textAlign: 'center' }}>{p.teks}</T>
      </View>
    );
  const tombolSimpan = (teks: string, loading: boolean, onTap: () => void) => (
    <View style={{ alignItems: 'center' }}>
      <Tombol onTap={loading ? undefined : onTap} loading={loading} disabled={loading}>
        {teks}
      </Tombol>
    </View>
  );
  const opsiBahasa = (teks: string, kode: 'id' | 'en', aktif: boolean) => (
    <BouncyTap onTap={() => pilihBahasa(kode)}>
      <View
        style={{
          height: 46,
          paddingHorizontal: 20,
          borderRadius: 23,
          borderWidth: 2,
          borderColor: aktif ? W.hijau : 'transparent',
          backgroundColor: aktif ? W.limau : W.abu,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ marginRight: 12 }}>
          <Bendera kode={kode} ukuran={20} />
        </View>
        <T style={{ fontSize: 17, fontWeight: '700', color: W.teks }} numberOfLines={1}>
          {teks}
        </T>
      </View>
    </BouncyTap>
  );

  return (
    <PanelKerangka
      warna="#FFFFFF"
      warnaLencana={W.biru}
      warnaLabel={W.biru}
      warnaTeksLabel="#FFFFFF"
      warnaPanah={W.biru}
      ikon="settings"
      judul={t('pengaturan')}
    >
      <ScrollView contentContainerStyle={{ paddingHorizontal: 28, paddingBottom: 28 }}>
        {judulBagian(t('profil'))}
        {label(t('nama'))}
        <IsianPill controller={cNama} hint={t('nama')} />
        {label(t('email'))}
        <IsianPill controller={cEmail} hint={t('email')} tipe="email-address" />
        {label(t('label_karakter'))}
        <IsianPill controller={cKarakter} hint={t('tulis_disini')} maksHuruf={20} />
        {info(pesanProfil)}
        <View style={{ height: 6 }} />
        {tombolSimpan(t('simpan'), loadingProfil, simpanProfil)}
        {judulBagian(t('ubah_password'))}
        {data.user.punyaPassword ? (
          <>
            {label(t('password_lama'))}
            <IsianPill controller={cLama} hint={t('password_lama')} rahasia />
          </>
        ) : null}
        {label(t('password_baru'))}
        <IsianPill controller={cBaru} hint={t('password_baru')} rahasia />
        {label(t('ulangi_password'))}
        <IsianPill controller={cUlang} hint={t('ulangi_password')} rahasia />
        {info(pesanPassword)}
        <View style={{ height: 6 }} />
        {tombolSimpan(t('ubah_password'), loadingPassword, ubahPassword)}
        {judulBagian(t('bahasa'))}
        {opsiBahasa('Bahasa Indonesia', 'id', bahasaState.kode === 'id')}
        <View style={{ height: 10 }} />
        {opsiBahasa('English', 'en', bahasaState.kode === 'en')}
        <View style={{ height: 26 }} />
        <TombolGaris onTap={keluar} ikon="logout" style={{ alignSelf: 'stretch' }}>
          {t('keluar')}
        </TombolGaris>
      </ScrollView>
    </PanelKerangka>
  );
};

// ---------- Cobain (katalog makanan) ----------
const DetailCobain = ({ makanan, onSuapi }: { makanan: Makanan; onSuapi: () => void }) => {
  const { tutupPanel, showSnack } = useApp();
  const [gram, setGram] = useState('100');
  const [loading, setLoading] = useState(false);
  const g = parseInt(gram, 10) || 0;
  const f = g / 100;
  const nama = namaMakanan(makanan);
  const nilai = (label: string, n: number, warna: string) => (
    <View style={{ alignItems: 'center' }}>
      <T style={judul(26, warna)}>{String(n)}</T>
      <T style={{ fontSize: 11, fontWeight: '600', color: W.abuTua }}>{label}</T>
    </View>
  );
  const catat = async () => {
    if (g < 1) return;
    setLoading(true);
    const [hasil, error] = await simpanMakanan(jenisMakanSekarang(), nama, [{ nama, gram: g }]);
    setLoading(false);
    tutupPanel();
    const teks = error ?? `${t('tercatat', { n: String((hasil as HasilMakan).kalori) })}${(hasil as HasilMakan).koin > 0 ? `  🪙 +${(hasil as HasilMakan).koin}` : ''}`;
    showSnack(teks);
  };
  return (
    <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24 }}>
      <T style={{ ...judul(28, W.biru), textAlign: 'center' }}>{`${makanan.ikon}  ${nama}`}</T>
      <View style={{ height: 14 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T style={{ fontWeight: '700' }}>{t('berat_porsi')}</T>
        <View style={{ flex: 1 }} />
        <View style={{ width: 90, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: W.abu }}>
          <TextInput
            value={gram}
            onChangeText={setGram}
            keyboardType="number-pad"
            textAlign="center"
            style={{ flex: 1, fontFamily: FONT.med, fontSize: 16, color: W.teks, paddingVertical: 6 }}
          />
          <T style={{ color: W.abuTua, fontSize: 13 }}>gr</T>
        </View>
      </View>
      <View style={{ height: 14 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {nilai(t('kkal'), Math.round(makanan.kalori * f), W.biru)}
        {nilai(t('karbo'), Math.round(makanan.karbo * f), W.emas)}
        {nilai(t('lemak'), Math.round(makanan.lemak * f), W.hijau)}
        {nilai(t('protein'), Math.round(makanan.protein * f), W.pink)}
      </View>
      <View style={{ height: 18 }} />
      <Tombol
        warna={W.kuning}
        warnaTeks={W.teks}
        ikon="restaurant"
        onTap={() => {
          tutupPanel();
          onSuapi();
        }}
        style={{ alignSelf: 'stretch' }}
      >
        {t('suapi_tombol')}
      </Tombol>
      <View style={{ height: 10 }} />
      <Tombol onTap={loading ? undefined : catat} loading={loading} style={{ alignSelf: 'stretch' }}>
        {t('catat_makan')}
      </Tombol>
    </View>
  );
};

export const CobainPanel = ({ data }: { data: BerandaModel }) => {
  const { width } = useWindowDimensions();
  const { bukaPanel } = useApp();
  const [pilih, setPilih] = useState('buah');
  const itemW = (width - 44 - 20) / 3;
  const itemH = itemW / 0.82;
  return (
    <PanelKerangka
      warna={W.emas}
      warnaLencana={W.hijau}
      warnaIkon={W.oranye}
      warnaLabel="#FFFFFF"
      warnaTeksLabel={W.biru}
      warnaPanah={W.biru}
      ikon="restaurant"
      judul={t('cobain')}
    >
      <MuatData<Makanan[]>
        kunci="makanan"
        segar={SEHARI}
        ambil={daftarMakanan}
        builder={(daftar) => {
          const tampil = daftar.filter((m) => m.kategori === pilih);
          const suapi = (makanan?: Makanan) => bukaPanel(<SuapiPanel daftar={daftar} awal={makanan} baju={data.baju} status={data.survei?.status} />);
          return (
            <View style={{ flex: 1 }}>
              <View style={{ paddingHorizontal: 22, marginBottom: 10 }}>
                <BouncyTap onTap={() => suapi()}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', height: 84, paddingLeft: 12, paddingRight: 13, borderRadius: 20, backgroundColor: W.kuning, overflow: 'hidden' }}>
                    <Image source={GAMBAR.zimo_semangat} style={{ width: 62, height: 98, marginTop: 24 }} resizeMode="contain" />
                    <View style={{ width: 10 }} />
                    <View style={{ flex: 1 }}>
                      <T style={judul(22, W.teks)}>{t('suapi_judul')}</T>
                      <T style={{ color: W.teks, fontWeight: '600', fontSize: 11.5, lineHeight: 16, marginTop: 1 }}>{t('suapi_banner')}</T>
                    </View>
                    <MaterialIcons name="chevron-right" size={24} color={W.teks} />
                  </View>
                </BouncyTap>
              </View>
              <View style={{ paddingHorizontal: 22, marginBottom: 10 }}>
                <BouncyTap onTap={() => bukaPanel(<DuniaPanel />)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', padding: 13, borderRadius: 20, backgroundColor: W.biru }}>
                    <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}>
                      <T style={{ fontSize: 24 }}>🌏</T>
                    </View>
                    <View style={{ width: 10 }} />
                    <View style={{ flex: 1 }}>
                      <T style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13 }}>{t('dunia_judul')}</T>
                      <T style={{ color: 'rgba(255,255,255,0.86)', fontWeight: '600', fontSize: 10.5, marginTop: 1 }}>{t('dunia_banner')}</T>
                    </View>
                    <MaterialIcons name="chevron-right" size={24} color="#FFFFFF" />
                  </View>
                </BouncyTap>
              </View>
              <View style={{ paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <T style={{ color: '#7A6A1A', fontWeight: '600', fontSize: 12 }}>{t('asupan_makan')}</T>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxWidth: '72%' }}>
                  {KATEGORI.map((k) => (
                    <Pressable key={k} onPress={() => setPilih(k)} style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, backgroundColor: pilih === k ? W.hijauTua : W.hijau, marginLeft: 4 }}>
                      <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>{t(`kat_${k}`)}</T>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
              <View style={{ height: 10 }} />
              <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 4, paddingBottom: 22 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                  {tampil.map((m) => (
                    <BouncyTap key={m.id} onTap={() => bukaPanel(<DetailCobain makanan={m} onSuapi={() => suapi(m)} />)} style={{ width: itemW, height: itemH, marginBottom: 12 }}>
                      <View style={{ flex: 1, alignItems: 'center' }}>
                        <View style={{ flex: 1, alignSelf: 'stretch', backgroundColor: '#FFFFFF', borderRadius: 18, padding: 3 }}>
                          <View style={{ flex: 1, borderRadius: 15, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                            {m.foto && FOTO_MAKANAN[m.foto] ? (
                              <Image source={FOTO_MAKANAN[m.foto]} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                            ) : (
                              <T style={{ fontSize: 38 }}>{m.ikon}</T>
                            )}
                          </View>
                        </View>
                        <View style={{ height: 4 }} />
                        <T style={{ fontWeight: '700', fontSize: 12 }} numberOfLines={1}>
                          {namaMakanan(m)}
                        </T>
                      </View>
                    </BouncyTap>
                  ))}
                </View>
              </ScrollView>
            </View>
          );
        }}
      />
    </PanelKerangka>
  );
};

export { SpinnerTengah, ActivityIndicator, T };
