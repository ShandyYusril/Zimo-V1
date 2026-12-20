import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Image, Pressable, RefreshControl, ScrollView, View, useWindowDimensions } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';

import { FOTO_MAKANAN } from '../assets';
import { KotakDialog, useApp } from '../context';
import { t } from '../i18n';
import { daftarMakanan } from '../services/beranda';
import { ambilInstan, hapusInstan, kirimPesan, sukaInstan } from '../services/instan';
import { FONT, W, judul, statusColor } from '../theme';
import type { CeritaInstan, DataInstan, Makanan, PenggunaSosial } from '../types';
import { Aman, BouncyTap, T } from '../ui';
import { MuatData } from '../widgets';
import { BuatInstan } from './BuatInstan';
import { DaftarObrolan, RuangObrolan } from './Obrolan';
import { PenontonInstan } from './PenontonInstan';
import { TemanPanel } from './TemanPanel';
import {
  inisialNama,
  kelompokkanCerita,
  ratakanKelompok,
  rekomendasiGizi,
  sumberFotoInstan,
  waktuRelatif,
  warnaAvatar,
} from './utils';

interface MuatanInstan {
  data: DataInstan;
  makanan: Makanan[];
}

const ambilMuatan = async (): Promise<MuatanInstan> => {
  const [data, makanan] = await Promise.all([
    ambilInstan(),
    daftarMakanan().catch(() => [] as Makanan[]),
  ]);
  return { data, makanan };
};

export const InstanScreen = ({
  aktif = true,
  statusGizi,
  onKunciGeser,
  onKembaliBeranda,
}: {
  aktif?: boolean;
  statusGizi: string | null | undefined;
  onKunciGeser?: (kunci: boolean) => void;
  onKembaliBeranda?: () => void;
}) => (
  <MuatData<MuatanInstan>
    ambil={ambilMuatan}
    builder={(muatan, muatUlang) => (
      <IsiInstan
        aktif={aktif}
        muatan={muatan}
        muatUlang={muatUlang}
        statusGizi={statusGizi}
        onKunciGeser={onKunciGeser}
        onKembaliBeranda={onKembaliBeranda}
      />
    )}
  />
);

const IsiInstan = ({
  aktif,
  muatan,
  muatUlang,
  statusGizi,
  onKunciGeser,
  onKembaliBeranda,
}: {
  aktif: boolean;
  muatan: MuatanInstan;
  muatUlang: () => Promise<void>;
  statusGizi: string | null | undefined;
  onKunciGeser?: (kunci: boolean) => void;
  onKembaliBeranda?: () => void;
}) => {
  const { bukaPanel, showDialog, tutupDialog, showSnack, adaOverlay } = useApp();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<'cerita' | 'obrolan'>('cerita');
  const [tampilan, setTampilan] = useState<'utama' | 'buat' | 'chat'>('utama');
  const [temanChat, setTemanChat] = useState<PenggunaSosial | null>(null);
  const [cerita, setCerita] = useState<CeritaInstan[]>(muatan.data.cerita);
  const [penonton, setPenonton] = useState<{ daftar: CeritaInstan[]; indeks: number } | null>(null);
  const [menyegarkan, setMenyegarkan] = useState(false);

  useEffect(() => {
    setCerita(muatan.data.cerita);
  }, [muatan.data.cerita]);

  useEffect(() => {
    onKunciGeser?.(tampilan !== 'utama' || tab !== 'cerita' || penonton != null);
  }, [tampilan, tab, penonton, onKunciGeser]);

  useEffect(() => {
    return () => onKunciGeser?.(false);
  }, []);

  useEffect(() => {
    if (!aktif) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (adaOverlay) return false;
      if (penonton != null) {
        setPenonton(null);
        return true;
      }
      if (tampilan !== 'utama') {
        setTampilan('utama');
        return true;
      }
      if (tab === 'obrolan') {
        setTab('cerita');
        return true;
      }
      if (onKembaliBeranda != null) {
        onKembaliBeranda();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [aktif, adaOverlay, penonton, tampilan, tab, onKembaliBeranda]);

  const kelompok = useMemo(() => kelompokkanCerita(cerita), [cerita]);
  const ratakan = useMemo(() => ratakanKelompok(kelompok), [kelompok]);
  const rekomendasi = useMemo(() => rekomendasiGizi(statusGizi, muatan.makanan), [statusGizi, muatan.makanan]);
  const totalBelumDibaca = muatan.data.obrolan.reduce((n, o) => n + o.belumDibaca, 0);

  const bukaCerita = (id: number | string) => {
    const indeks = ratakan.daftar.findIndex((c) => String(c.id) === String(id));
    if (indeks >= 0) setPenonton({ daftar: ratakan.daftar, indeks });
  };

  const bukaCeritaPenulis = (id: number) => {
    const awal = ratakan.awal[String(id)];
    if (awal != null) setPenonton({ daftar: ratakan.daftar, indeks: awal });
  };

  const bukaTemanPanel = async () => {
    const pilih = await bukaPanel<PenggunaSosial>(<TemanPanel onBerubah={() => void muatUlang()} />);
    if (pilih != null) {
      setTemanChat(pilih);
      setTampilan('chat');
    }
  };

  const ubahCerita = (id: number | string, ubah: (c: CeritaInstan) => CeritaInstan) => {
    setCerita((cs) => cs.map((c) => (String(c.id) === String(id) ? ubah(c) : c)));
    setPenonton((p) =>
      p == null ? p : { ...p, daftar: p.daftar.map((c) => (String(c.id) === String(id) ? ubah(c) : c)) },
    );
  };

  const suka = async (c: CeritaInstan) => {
    try {
      const hasil = await sukaInstan(c);
      ubahCerita(c.id, (x) => ({ ...x, suka: hasil.suka, jumlahSuka: hasil.jumlah }));
    } catch (e: any) {
      showSnack(String(e?.message ?? t('instan_gagal_suka')));
    }
  };

  const kirimBalasan = async (temanId: number, isi: string, instanId: number | string) => {
    await kirimPesan(temanId, isi, instanId);
    await muatUlang();
  };

  const hapus = (c: CeritaInstan) => {
    showDialog(
      <KotakDialog
        judul={t('instan_hapus_judul')}
        isi={t('instan_hapus_isi')}
        aksi={[
          { teks: t('batal'), onTap: () => tutupDialog() },
          {
            teks: t('hapus'),
            onTap: async () => {
              tutupDialog();
              try {
                await hapusInstan(c.id);
                setCerita((cs) => cs.filter((x) => String(x.id) !== String(c.id)));
                setPenonton(null);
                showSnack(t('instan_terhapus'));
                await muatUlang();
              } catch (e: any) {
                showSnack(String(e?.message ?? t('instan_gagal_hapus')));
              }
            },
          },
        ]}
      />,
    );
  };

  const selesaiBuat = async (baru: CeritaInstan) => {
    setTampilan('utama');
    setTab('cerita');
    setCerita((cs) => [baru, ...cs.filter((c) => String(c.id) !== String(baru.id))]);
    await muatUlang();
  };

  const segarkan = async () => {
    setMenyegarkan(true);
    try {
      await muatUlang();
    } finally {
      setMenyegarkan(false);
    }
  };

  if (tampilan === 'buat') {
    return (
      <View style={{ flex: 1, backgroundColor: W.krem }}>
        <BuatInstan
          makanan={muatan.makanan}
          statusGizi={statusGizi}
          onBatal={() => setTampilan('utama')}
          onSelesai={selesaiBuat}
        />
      </View>
    );
  }

  if (tampilan === 'chat' && temanChat != null) {
    return (
      <View style={{ flex: 1, backgroundColor: '#F7F4E8' }}>
        <Aman style={{ backgroundColor: '#F7F4E8' }}>
          <RuangObrolan teman={temanChat} onKembali={() => setTampilan('utama')} />
        </Aman>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: W.krem }}>
      <Aman style={{ backgroundColor: W.krem }}>
        <View style={{ flex: 1 }}>
          <LatarInstan />
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 26 }}
            refreshControl={
              <RefreshControl refreshing={menyegarkan} onRefresh={segarkan} tintColor={W.hijauTua} colors={[W.hijauTua]} />
            }
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingTop: 6 }}>
              {onKembaliBeranda != null ? (
                <Pressable
                  onPress={() => {
                    setTab('cerita');
                    setTampilan('utama');
                    onKembaliBeranda();
                  }}
                  hitSlop={8}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    backgroundColor: 'rgba(255,255,255,0.82)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 8,
                  }}
                >
                  <MaterialIcons name="arrow-back" size={23} color={W.teks} />
                </Pressable>
              ) : null}
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <T style={judul(32, W.teks)}>{t('instan_judul')}</T>
                  <View
                    style={{
                      backgroundColor: W.kuning,
                      borderRadius: 7,
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      marginLeft: 8,
                      transform: [{ rotate: '-4deg' }],
                    }}
                  >
                    <T style={{ fontSize: 8.5, fontWeight: '900', color: W.teks }}>{t('instan_baru')}</T>
                  </View>
                </View>
                <T style={{ fontSize: 10.5, fontWeight: '600', color: W.abuTua, marginTop: -1 }}>{t('instan_sub')}</T>
              </View>
              <Pressable
                onPress={bukaTemanPanel}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: 'rgba(255,255,255,0.82)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 7,
                }}
              >
                <MaterialIcons name="person-add-alt-1" size={20} color={W.hijauTua} />
                {muatan.data.permintaan.length > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      right: 1,
                      top: 1,
                      minWidth: 15,
                      height: 15,
                      borderRadius: 8,
                      backgroundColor: W.merah,
                      borderWidth: 1.5,
                      borderColor: W.krem,
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: 2,
                    }}
                  >
                    <T style={{ color: '#FFFFFF', fontSize: 8, fontWeight: '700' }}>{String(muatan.data.permintaan.length)}</T>
                  </View>
                ) : null}
              </Pressable>
              <Pressable
                onPress={() => setTampilan('buat')}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: W.kuning,
                  paddingHorizontal: 12,
                }}
              >
                <MaterialIcons name="add-a-photo" size={17} color={W.teks} />
                <T style={{ fontWeight: '800', fontSize: 11.5, color: W.teks, marginLeft: 5 }}>{t('instan_buat')}</T>
              </Pressable>
            </View>

            {/* Tab Cerita / Obrolan */}
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: 'rgba(255,255,255,0.72)',
                borderRadius: 21,
                padding: 4,
                marginHorizontal: 14,
                marginTop: 14,
                borderWidth: 1,
                borderColor: 'rgba(17,17,17,0.05)',
              }}
            >
              {[
                { kunci: 'cerita' as const, label: t('instan_tab_cerita'), ikon: 'auto-awesome' as const },
                { kunci: 'obrolan' as const, label: t('instan_tab_obrolan'), ikon: 'forum' as const },
              ].map((x) => {
                const aktif = tab === x.kunci;
                return (
                  <Pressable
                    key={x.kunci}
                    onPress={() => setTab(x.kunci)}
                    style={{
                      flex: 1,
                      height: 36,
                      borderRadius: 17,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: aktif ? '#FFFFFF' : 'transparent',
                      shadowColor: '#000000',
                      shadowOpacity: aktif ? 0.08 : 0,
                      shadowRadius: 5,
                      shadowOffset: { width: 0, height: 2 },
                      elevation: aktif ? 2 : 0,
                    }}
                  >
                    <MaterialIcons name={x.ikon} size={16} color={aktif ? W.hijauTua : W.abuTua} />
                    <T style={{ fontSize: 12, fontWeight: '700', color: aktif ? W.teks : W.abuTua, marginLeft: 6 }}>{x.label}</T>
                    {x.kunci === 'obrolan' && totalBelumDibaca > 0 ? (
                      <View
                        style={{
                          minWidth: 17,
                          height: 17,
                          borderRadius: 9,
                          backgroundColor: W.merah,
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingHorizontal: 4,
                          marginLeft: 5,
                        }}
                      >
                        <T style={{ color: '#FFFFFF', fontSize: 8.5, fontWeight: '700' }}>{String(totalBelumDibaca)}</T>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            {tab === 'cerita' ? (
              <>
                <CeritaTray
                  kelompok={kelompok}
                  onBuka={bukaCeritaPenulis}
                  onTambah={() => setTampilan('buat')}
                  onTeman={bukaTemanPanel}
                />
                <KartuRekomendasi
                  rekomendasi={rekomendasi}
                  statusGizi={statusGizi}
                  lebar={width}
                />
                <CeritaTeman
                  cerita={cerita}
                  lebar={width}
                  onBuka={bukaCerita}
                  onTambah={() => setTampilan('buat')}
                />
              </>
            ) : (
              <View style={{ marginTop: 14 }}>
                <DaftarObrolan
                  obrolan={muatan.data.obrolan}
                  onBuka={(teman) => {
                    setTemanChat(teman);
                    setTampilan('chat');
                  }}
                  onCariTeman={bukaTemanPanel}
                />
              </View>
            )}
          </ScrollView>
        </View>
      </Aman>

      {penonton != null ? (
        <PenontonInstan
          daftar={penonton.daftar}
          indeksAwal={penonton.indeks}
          statusGizi={statusGizi}
          makanan={muatan.makanan}
          onTutup={() => setPenonton(null)}
          onSuka={suka}
          onKirimBalasan={kirimBalasan}
          onHapus={hapus}
        />
      ) : null}
    </View>
  );
};

// Aksen latar: lingkaran hijau lembut + garis kertas, bukan gradasi AI
const LatarInstan = () => (
  <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>
    <View style={{ position: 'absolute', width: 230, height: 230, borderRadius: 115, backgroundColor: 'rgba(139,174,54,0.12)', right: -80, top: 80 }} />
    <View style={{ position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,230,0,0.12)', left: -70, top: 330 }} />
    <View style={{ position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(36,165,195,0.08)', right: 30, top: 620 }} />
  </View>
);

const CeritaTray = ({
  kelompok,
  onBuka,
  onTambah,
  onTeman,
}: {
  kelompok: ReturnType<typeof kelompokkanCerita>;
  onBuka: (id: number) => void;
  onTambah: () => void;
  onTeman: () => void;
}) => {
  const punyaSendiri = kelompok.find((k) => k.saya);
  const teman = kelompok.filter((k) => !k.saya);
  return (
    <View style={{ marginTop: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 }}>
        <T style={{ fontWeight: '700', fontSize: 12.5, color: W.teks }}>{t('instan_cerita_hari_ini')}</T>
        <View style={{ flex: 1 }} />
        <T style={{ fontSize: 10, fontWeight: '600', color: W.abuTua }}>{t('instan_geser')}</T>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 9, paddingBottom: 4 }}>
        <BouncyTap onTap={() => (punyaSendiri ? onBuka(punyaSendiri.penulis.id) : onTambah())}>
          <View style={{ width: 76, alignItems: 'center', marginRight: 5 }}>
            <View
              style={{
                width: 70,
                height: 70,
                borderRadius: 35,
                backgroundColor: punyaSendiri ? W.hijau : '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: punyaSendiri ? W.kuning : '#D8D2BE',
                borderStyle: punyaSendiri ? 'solid' : 'dashed',
              }}
            >
              {punyaSendiri ? (
                <Image
                  source={sumberFotoInstan(punyaSendiri.cerita[0])}
                  style={{ width: 60, height: 60, borderRadius: 30 }}
                  resizeMode="cover"
                />
              ) : (
                <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: '#F3EFDF', alignItems: 'center', justifyContent: 'center' }}>
                  <MaterialIcons name="add-a-photo" size={24} color={W.hijauTua} />
                </View>
              )}
              <View
                style={{
                  position: 'absolute',
                  right: -1,
                  bottom: -1,
                  width: 23,
                  height: 23,
                  borderRadius: 12,
                  backgroundColor: W.kuning,
                  borderWidth: 2,
                  borderColor: W.krem,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="add" size={16} color={W.teks} />
              </View>
            </View>
            <T style={{ fontSize: 10, fontWeight: '700', color: W.teks, marginTop: 5, textAlign: 'center' }} numberOfLines={1}>
              {t('instan_cerita_kamu')}
            </T>
          </View>
        </BouncyTap>

        {teman.map((k) => {
          const cover = k.cerita[0];
          const av = warnaAvatar(k.penulis.id);
          return (
            <BouncyTap key={k.penulis.id} onTap={() => onBuka(k.penulis.id)}>
              <View style={{ width: 76, alignItems: 'center', marginRight: 5 }}>
                <LinearGradient
                  colors={[W.kuning, W.hijau, W.biru]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ width: 70, height: 70, borderRadius: 35, padding: 2.5 }}
                >
                  <View style={{ flex: 1, borderRadius: 32.5, backgroundColor: W.krem, padding: 2 }}>
                    <Image source={sumberFotoInstan(cover)} style={{ width: '100%', height: '100%', borderRadius: 29 }} resizeMode="cover" />
                  </View>
                </LinearGradient>
                {k.cerita.length > 1 ? (
                  <View
                    style={{
                      position: 'absolute',
                      right: 3,
                      top: 3,
                      minWidth: 19,
                      height: 19,
                      borderRadius: 10,
                      backgroundColor: 'rgba(17,17,17,0.72)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: 4,
                      borderWidth: 1.5,
                      borderColor: W.krem,
                    }}
                  >
                    <T style={{ color: '#FFFFFF', fontSize: 8.5, fontWeight: '700' }}>{String(k.cerita.length)}</T>
                  </View>
                ) : null}
                <T style={{ fontSize: 10, fontWeight: '700', color: W.teks, marginTop: 5, textAlign: 'center' }} numberOfLines={1}>
                  {k.penulis.namaKarakter || k.penulis.nama.split(' ')[0]}
                </T>
              </View>
            </BouncyTap>
          );
        })}

        <BouncyTap onTap={onTeman}>
          <View style={{ width: 76, alignItems: 'center', marginRight: 5 }}>
            <View
              style={{
                width: 70,
                height: 70,
                borderRadius: 35,
                backgroundColor: 'rgba(255,255,255,0.76)',
                borderWidth: 2,
                borderColor: '#D8D2BE',
                borderStyle: 'dashed',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="people-alt" size={27} color={W.hijauTua} />
            </View>
            <T style={{ fontSize: 10, fontWeight: '700', color: W.teks, marginTop: 5, textAlign: 'center' }}>{t('teman_judul')}</T>
          </View>
        </BouncyTap>
      </ScrollView>
    </View>
  );
};

const KartuRekomendasi = ({
  rekomendasi,
  statusGizi,
  lebar,
}: {
  rekomendasi: ReturnType<typeof rekomendasiGizi>;
  statusGizi: string | null | undefined;
  lebar: number;
}) => {
  const warna = statusGizi ? statusColor(statusGizi) : W.abuTua;
  return (
    <View
      style={{
        marginHorizontal: 14,
        marginTop: 12,
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 14,
        borderWidth: 1.5,
        borderColor: '#EDE8D6',
        overflow: 'hidden',
      }}
    >
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 5, backgroundColor: W.hijau }} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ backgroundColor: '#F3F0E4', borderRadius: 11, paddingHorizontal: 9, paddingVertical: 4, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: warna }} />
          <T style={{ fontSize: 9.5, fontWeight: '700', color: W.abuTua, marginLeft: 5 }}>
            {statusGizi ? `${t('instan_status_kamu')} ${t(`status_${statusGizi}`)}` : t('belum_survei')}
          </T>
        </View>
        <View style={{ flex: 1 }} />
        <Image source={require('../../assets/images/zimo_semangat.png')} style={{ width: 42, height: 42 }} resizeMode="contain" />
      </View>
      <T style={{ ...judul(21, W.teks), marginTop: 5 }}>{t(rekomendasi.judulKey)}</T>
      <T style={{ fontSize: 10.5, lineHeight: 15, fontWeight: '600', color: W.abuTua, marginTop: 4 }}>{t(rekomendasi.pesanKey)}</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingTop: 10, paddingBottom: 1 }}>
        {rekomendasi.daftar.slice(0, 7).map((r) => (
          <View
            key={r.makanan.id}
            style={{
              width: Math.max(112, Math.min(132, lebar * 0.31)),
              backgroundColor: '#F8F6ED',
              borderRadius: 17,
              padding: 7,
              marginRight: 8,
              borderWidth: 1,
              borderColor: '#EFEBDC',
            }}
          >
            <View style={{ height: 72, borderRadius: 13, overflow: 'hidden', backgroundColor: '#EEF5DA' }}>
              {FOTO_MAKANAN[r.makanan.foto] ? (
                <Image source={FOTO_MAKANAN[r.makanan.foto]} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              ) : null}
            </View>
            <T style={{ fontSize: 11, fontWeight: '700', color: W.teks, marginTop: 6 }} numberOfLines={1}>
              {r.makanan.namaId}
            </T>
            <T style={{ fontSize: 8.5, fontWeight: '600', color: W.abuTua, marginTop: 1, lineHeight: 12 }} numberOfLines={2}>
              {t(r.alasanKey)}
            </T>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const CeritaTeman = ({
  cerita,
  lebar,
  onBuka,
  onTambah,
}: {
  cerita: CeritaInstan[];
  lebar: number;
  onBuka: (id: number | string) => void;
  onTambah: () => void;
}) => {
  const penulisTampil = new Set<number>();
  const teman = cerita
    .filter((c) => {
      if (c.saya || penulisTampil.has(c.penulis.id)) return false;
      penulisTampil.add(c.penulis.id);
      return true;
    })
    .slice(0, 8);
  const kartuLebar = Math.min((lebar - 14 * 2 - 10) / 2, 220);
  return (
    <View style={{ marginTop: 15, paddingHorizontal: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T style={{ ...judul(20, W.teks) }}>{t('instan_dari_teman')}</T>
        <View style={{ flex: 1 }} />
        {teman.length > 0 ? (
          <T style={{ fontSize: 10, fontWeight: '600', color: W.abuTua }}>{t('instan_ketuk_lihat')}</T>
        ) : null}
      </View>
      {teman.length === 0 ? (
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 22,
            padding: 18,
            marginTop: 8,
            alignItems: 'center',
            borderWidth: 1.5,
            borderColor: '#EDE8D6',
          }}
        >
          <MaterialIcons name="photo-library" size={36} color={W.hijau} />
          <T style={{ fontSize: 13, fontWeight: '700', color: W.teks, marginTop: 8, textAlign: 'center' }}>{t('instan_kosong_judul')}</T>
          <T style={{ fontSize: 11, fontWeight: '600', color: W.abuTua, textAlign: 'center', marginTop: 4, lineHeight: 16 }}>
            {t('instan_kosong_sub')}
          </T>
          <Pressable
            onPress={onTambah}
            style={{ backgroundColor: W.hijau, borderRadius: 18, paddingHorizontal: 15, height: 38, justifyContent: 'center', marginTop: 11 }}
          >
            <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>{t('instan_buat')}</T>
          </Pressable>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {teman.map((c, i) => {
            const av = warnaAvatar(c.penulis.id);
            return (
              <BouncyTap key={String(c.id)} onTap={() => onBuka(c.id)} style={{ width: kartuLebar, marginTop: i < 2 ? 9 : 10 }}>
                <View
                  style={{
                    height: kartuLebar * 1.28,
                    borderRadius: 22,
                    overflow: 'hidden',
                    backgroundColor: av.latar,
                    borderWidth: 2,
                    borderColor: '#FFFFFF',
                  }}
                >
                  <Image source={sumberFotoInstan(c)} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                  <LinearGradient
                    colors={['rgba(0,0,0,0.06)', 'rgba(0,0,0,0.04)', 'rgba(0,0,0,0.76)']}
                    locations={[0, 0.45, 1]}
                    style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
                  />
                  <View style={{ position: 'absolute', left: 8, right: 8, top: 8, flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: av.latar, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.8)' }}>
                      <T style={{ fontFamily: FONT.bold, fontSize: 8, color: av.teks }}>
                        {inisialNama(c.penulis.nama, c.penulis.namaKarakter)}
                      </T>
                    </View>
                    <T style={{ flex: 1, color: '#FFFFFF', fontWeight: '700', fontSize: 9.5, marginLeft: 5 }} numberOfLines={1}>
                      {c.penulis.namaKarakter || c.penulis.nama}
                    </T>
                    <T style={{ color: 'rgba(255,255,255,0.8)', fontSize: 8.5, fontWeight: '600' }}>{waktuRelatif(c.dibuat)}</T>
                  </View>
                  <View style={{ position: 'absolute', left: 8, right: 8, bottom: 8 }}>
                    <T style={{ color: '#FFFFFF', fontSize: 10.5, fontWeight: '600', lineHeight: 14 }} numberOfLines={2}>
                      {c.caption}
                    </T>
                    <View
                      style={{
                        alignSelf: 'flex-start',
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: 'rgba(255,230,0,0.94)',
                        borderRadius: 9,
                        paddingHorizontal: 6,
                        paddingVertical: 3,
                        marginTop: 5,
                      }}
                    >
                      <MaterialIcons name="local-fire-department" size={11} color={W.merahTua} />
                      <T style={{ fontSize: 8.5, fontWeight: '800', color: W.merahTua, marginLeft: 2 }}>{`${c.gizi.kalori} ${t('kkal')}`}</T>
                    </View>
                  </View>
                </View>
              </BouncyTap>
            );
          })}
        </View>
      )}
    </View>
  );
};
