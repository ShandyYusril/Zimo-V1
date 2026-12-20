import React, { useState } from 'react';
import { Image, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { GAMBAR } from '../assets';
import { KotakDialog, useApp } from '../context';
import { t } from '../i18n';
import {
  bacaPengingat,
  izinNotifikasiSekarang,
  kirimNotifikasiUji,
  namaJadwal,
  rapikanJam,
  terapkanPengingat,
  type JadwalPengingat,
  type JenisPengingat,
  type PengaturanPengingat,
} from '../services/pengingat';
import { W, judul } from '../theme';
import { BouncyTap, type IkonNama, T, Tombol, TombolGaris } from '../ui';
import { MuatData, PanelKerangka } from '../widgets';

const META_JENIS: Record<JenisPengingat, { ikon: IkonNama; warna: string; muda: string }> = {
  sarapan: { ikon: 'free-breakfast', warna: '#D97706', muda: '#FFF2CC' },
  makan_siang: { ikon: 'lunch-dining', warna: '#0F8B8D', muda: '#DDF7F5' },
  makan_malam: { ikon: 'dinner-dining', warna: '#6D4AC4', muda: '#EDE6FF' },
  camilan: { ikon: 'icecream', warna: '#D6457A', muda: '#FFE6F0' },
  custom: { ikon: 'alarm', warna: '#3C7A1F', muda: '#E7F5D8' },
};

const PRESET_JAM = ['06:00', '07:00', '12:00', '16:00', '19:00', '20:00'];

const DialogJam = ({
  judul,
  awal,
  pakaiLabel = false,
  labelAwal = '',
  onSimpan,
}: {
  judul: string;
  awal: string;
  pakaiLabel?: boolean;
  labelAwal?: string;
  onSimpan: (jam: string, label: string) => void;
}) => {
  const { tutupDialog } = useApp();
  const [teks, setTeks] = useState(awal);
  const [label, setLabel] = useState(labelAwal);
  const [error, setError] = useState<string | null>(null);

  const simpan = () => {
    const jam = rapikanJam(teks);
    if (jam == null) return setError(t('pengingat_jam_invalid'));
    if (pakaiLabel && label.trim().length === 0) return setError(t('pengingat_label_wajib'));
    onSimpan(jam, label.trim());
    tutupDialog();
  };

  return (
    <View style={{ backgroundColor: W.m3Dialog, borderRadius: 28, padding: 24 }}>
      <T style={{ fontSize: 21, fontWeight: '600', color: W.m3Teks, marginBottom: 14 }}>{judul}</T>
      {pakaiLabel ? (
        <>
          <T style={{ fontSize: 12, fontWeight: '700', color: '#49454F', marginBottom: 5 }}>{t('pengingat_label')}</T>
          <TextInput
            value={label}
            onChangeText={(v) => {
              setLabel(v);
              setError(null);
            }}
            placeholder={t('pengingat_label_ph')}
            placeholderTextColor="#8A858F"
            maxLength={30}
            style={{ backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: W.teks, marginBottom: 12 }}
          />
        </>
      ) : null}
      <T style={{ fontSize: 12, fontWeight: '700', color: '#49454F', marginBottom: 5 }}>{t('pengingat_jam')}</T>
      <TextInput
        value={teks}
        onChangeText={(v) => {
          setTeks(v);
          setError(null);
        }}
        placeholder="07:30"
        placeholderTextColor="#8A858F"
        maxLength={5}
        keyboardType="numbers-and-punctuation"
        style={{ backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 22, fontWeight: '700', color: W.m3Teks, textAlign: 'center', letterSpacing: 2 }}
      />
      <T style={{ fontSize: 11, color: '#6B6670', marginTop: 5 }}>{t('pengingat_jam_format')}</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingTop: 10 }}>
        {PRESET_JAM.map((jam) => (
          <Pressable
            key={jam}
            onPress={() => {
              setTeks(jam);
              setError(null);
            }}
            style={{ paddingHorizontal: 11, paddingVertical: 6, borderRadius: 14, backgroundColor: teks === jam ? W.hijau : '#FFFFFF', marginRight: 7 }}
          >
            <T style={{ fontSize: 12, fontWeight: '700', color: teks === jam ? '#FFFFFF' : W.teks }}>{jam}</T>
          </Pressable>
        ))}
      </ScrollView>
      {error != null ? <T style={{ fontSize: 12, color: W.merah, fontWeight: '700', marginTop: 10 }}>{error}</T> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 18 }}>
        <Pressable onPress={() => tutupDialog()} style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, marginRight: 4 }}>
          <T style={{ color: W.m3Primary, fontWeight: '700', fontSize: 14 }}>{t('batal')}</T>
        </Pressable>
        <Pressable onPress={simpan} style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: W.m3Primary, marginLeft: 4 }}>
          <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14 }}>{t('simpan')}</T>
        </Pressable>
      </View>
    </View>
  );
};

const FormPengingat = ({ awal }: { awal: { pengaturan: PengaturanPengingat; izin: boolean } }) => {
  const { showSnack, showDialog, tutupDialog } = useApp();
  const [pengaturan, setPengaturan] = useState(awal.pengaturan);
  const [izin, setIzin] = useState(awal.izin);
  const [loading, setLoading] = useState(false);
  const [loadingUji, setLoadingUji] = useState(false);

  const ubah = (patch: Partial<PengaturanPengingat>) => setPengaturan((p) => ({ ...p, ...patch }));

  const ubahJadwal = (id: string, patch: Partial<JadwalPengingat>) =>
    setPengaturan((p) => ({ ...p, jadwal: p.jadwal.map((j) => (j.id === id ? { ...j, ...patch } : j)) }));

  const bukaDialogJam = async (j: JadwalPengingat) => {
    await showDialog(
      <DialogJam
        judul={t('pengingat_ubah_judul', { nama: namaJadwal(j) })}
        awal={j.jam}
        pakaiLabel={j.jenis === 'custom'}
        labelAwal={j.label ?? ''}
        onSimpan={(jam, label) => ubahJadwal(j.id, { jam, ...(j.jenis === 'custom' ? { label } : {}) })}
      />,
    );
  };

  const bukaDialogStreak = async () => {
    await showDialog(
      <DialogJam
        judul={t('pengingat_streak_judul')}
        awal={pengaturan.jamStreak}
        onSimpan={(jam) => ubah({ jamStreak: jam })}
      />,
    );
  };

  const tambahJadwal = async () => {
    const id = `custom-${Date.now()}`;
    await showDialog(
      <DialogJam
        judul={t('pengingat_tambah_judul')}
        awal="16:00"
        pakaiLabel
        onSimpan={(jam, label) =>
          setPengaturan((p) => ({
            ...p,
            jadwal: [...p.jadwal, { id, jenis: 'custom', jam, aktif: true, label }],
          }))
        }
      />,
    );
  };

  const hapusJadwal = async (j: JadwalPengingat) => {
    const yakin = await showDialog<boolean>(
      <KotakDialog
        judul={t('pengingat_hapus_tanya')}
        aksi={[
          { teks: t('batal'), onTap: () => tutupDialog(false) },
          { teks: t('hapus'), onTap: () => tutupDialog(true) },
        ]}
      />,
    );
    if (yakin === true) setPengaturan((p) => ({ ...p, jadwal: p.jadwal.filter((x) => x.id !== j.id) }));
  };

  const simpan = async () => {
    const jadwal: JadwalPengingat[] = [];
    for (const j of pengaturan.jadwal) {
      const jam = rapikanJam(j.jam);
      if (jam == null) return showSnack(t('pengingat_jam_invalid'));
      jadwal.push({ ...j, jam });
    }
    const jamStreak = rapikanJam(pengaturan.jamStreak);
    if (jamStreak == null) return showSnack(t('pengingat_jam_invalid'));
    const rapi: PengaturanPengingat = { ...pengaturan, jadwal, jamStreak };
    setLoading(true);
    const hasil = await terapkanPengingat(rapi);
    setLoading(false);
    setPengaturan(rapi);
    setIzin(hasil.izin);
    if (!hasil.tersimpan) return showSnack(t('pengingat_gagal_jadwal'));
    if (!hasil.izin) return showSnack(t('pengingat_tersimpan_izin'));
    if (!hasil.notifikasi) return showSnack(t('pengingat_gagal_jadwal'));
    showSnack(t('pengingat_tersimpan'));
  };

  const uji = async () => {
    if (loadingUji) return;
    setLoadingUji(true);
    const ok = await kirimNotifikasiUji();
    setLoadingUji(false);
    setIzin(await izinNotifikasiSekarang());
    showSnack(ok ? t('pengingat_uji_terkirim') : t('pengingat_uji_gagal'));
  };

  const barisJadwal = (j: JadwalPengingat) => {
    const meta = META_JENIS[j.jenis];
    return (
      <View
        key={j.id}
        style={{
          marginBottom: 9,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 20,
          backgroundColor: '#FFFFFF',
          opacity: pengaturan.aktif ? 1 : 0.6,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 42, height: 42, borderRadius: 15, backgroundColor: meta.muda, alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name={meta.ikon} size={24} color={meta.warna} />
          </View>
          <View style={{ width: 10 }} />
          <View style={{ flex: 1 }}>
            <T style={{ fontWeight: '800', fontSize: 14, color: W.teks }} numberOfLines={1}>
              {namaJadwal(j)}
            </T>
            <BouncyTap onTap={() => bukaDialogJam(j)} disabled={!pengaturan.aktif}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2, alignSelf: 'flex-start' }}>
                <MaterialIcons name="schedule" size={15} color={meta.warna} />
                <View style={{ width: 4 }} />
                <T style={{ fontWeight: '800', fontSize: 15, color: meta.warna }}>{j.jam}</T>
                <MaterialIcons name="edit" size={14} color={W.abuTua} style={{ marginLeft: 5 }} />
              </View>
            </BouncyTap>
          </View>
          {j.jenis === 'custom' ? (
            <Pressable onPress={() => hapusJadwal(j)} hitSlop={8} style={{ padding: 6, marginRight: 2 }}>
              <MaterialIcons name="delete-outline" size={22} color={W.merah} />
            </Pressable>
          ) : null}
          <Switch
            value={j.aktif && pengaturan.aktif}
            onValueChange={(v) => ubahJadwal(j.id, { aktif: v })}
            disabled={!pengaturan.aktif}
            trackColor={{ false: '#D3D3D3', true: W.hijau }}
            thumbColor={j.aktif && pengaturan.aktif ? W.kuning : '#FFFFFF'}
          />
        </View>
      </View>
    );
  };

  const aktifMakan = pengaturan.aktif ? pengaturan.jadwal.filter((j) => j.aktif).sort((a, b) => a.jam.localeCompare(b.jam)) : [];

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 28 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.12)' }}>
        <Image source={GAMBAR.zimo_lambai} style={{ width: 66, height: 66 }} resizeMode="contain" />
        <View style={{ width: 10 }} />
        <T style={{ flex: 1, color: '#FFFFFF', fontSize: 12.5, lineHeight: 18, fontWeight: '600' }}>{t('pengingat_sub')}</T>
      </View>
      <View style={{ height: 12 }} />

      {!izin ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 13, borderRadius: 20, backgroundColor: '#FFF2C2', marginBottom: 12 }}>
          <MaterialIcons name="notifications-off" size={22} color={W.merahTua} />
          <View style={{ width: 10 }} />
          <T style={{ flex: 1, color: W.merahTua, fontSize: 12, lineHeight: 17, fontWeight: '700' }}>{t('pengingat_izin_belum')}</T>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 13, borderRadius: 20, backgroundColor: 'rgba(198,227,127,0.22)', marginBottom: 12 }}>
          <MaterialIcons name="notifications-active" size={22} color={W.limau} />
          <View style={{ width: 10 }} />
          <T style={{ flex: 1, color: '#FFFFFF', fontSize: 12, lineHeight: 17, fontWeight: '600' }}>{t('pengingat_izin_ok')}</T>
        </View>
      )}

      <View style={{ padding: 14, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.18)', marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <T style={judul(20, W.kuning)}>{t('pengingat_makan_judul')}</T>
            <T style={{ color: 'rgba(255,255,255,0.82)', fontSize: 11.5, lineHeight: 16.5, fontWeight: '500', marginTop: 3 }}>{t('pengingat_makan_sub')}</T>
          </View>
          <View style={{ width: 10 }} />
          <Switch
            value={pengaturan.aktif}
            onValueChange={(v) => ubah({ aktif: v })}
            trackColor={{ false: 'rgba(255,255,255,0.3)', true: W.hijau }}
            thumbColor={pengaturan.aktif ? W.kuning : '#FFFFFF'}
          />
        </View>
        <View style={{ height: 12 }} />
        {pengaturan.jadwal.map(barisJadwal)}
        <BouncyTap onTap={tambahJadwal} disabled={!pengaturan.aktif}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: 18, borderWidth: 2, borderColor: W.kuning, borderStyle: 'dashed', opacity: pengaturan.aktif ? 1 : 0.5 }}>
            <MaterialIcons name="add-alarm" size={20} color={W.kuning} />
            <View style={{ width: 6 }} />
            <T style={{ color: W.kuning, fontWeight: '800', fontSize: 13 }}>{t('pengingat_tambah')}</T>
          </View>
        </BouncyTap>
      </View>

      <View style={{ padding: 14, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.18)', marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 42, height: 42, borderRadius: 15, backgroundColor: 'rgba(242,68,74,0.25)', alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name="local-fire-department" size={26} color={W.kuning} />
          </View>
          <View style={{ width: 10 }} />
          <View style={{ flex: 1 }}>
            <T style={judul(20, W.kuning)}>{t('pengingat_streak_judul')}</T>
            <T style={{ color: 'rgba(255,255,255,0.82)', fontSize: 11.5, lineHeight: 16.5, fontWeight: '500', marginTop: 2 }}>{t('pengingat_streak_sub')}</T>
          </View>
          <View style={{ width: 10 }} />
          <Switch
            value={pengaturan.streakAktif}
            onValueChange={(v) => ubah({ streakAktif: v })}
            trackColor={{ false: 'rgba(255,255,255,0.3)', true: W.merah }}
            thumbColor={pengaturan.streakAktif ? W.kuning : '#FFFFFF'}
          />
        </View>
        <View style={{ height: 10 }} />
        <BouncyTap onTap={bukaDialogStreak} disabled={!pengaturan.streakAktif}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 16, backgroundColor: '#FFFFFF', opacity: pengaturan.streakAktif ? 1 : 0.55 }}>
            <MaterialIcons name="schedule" size={18} color={W.merahTua} />
            <View style={{ width: 6 }} />
            <T style={{ flex: 1, color: W.teks, fontWeight: '700', fontSize: 13 }}>{t('pengingat_streak_aktif')}</T>
            <T style={{ color: W.merahTua, fontWeight: '900', fontSize: 17 }}>{pengaturan.jamStreak}</T>
            <MaterialIcons name="edit" size={15} color={W.abuTua} style={{ marginLeft: 5 }} />
          </View>
        </BouncyTap>
      </View>

      <View style={{ padding: 14, borderRadius: 24, backgroundColor: 'rgba(255,230,0,0.16)', marginBottom: 14 }}>
        <T style={judul(18, W.kuning)}>{t('pengingat_ringkasan')}</T>
        <View style={{ height: 6 }} />
        {aktifMakan.length === 0 ? (
          <T style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>{t('pengingat_tidak_ada')}</T>
        ) : (
          <T style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' }}>
            {t('pengingat_ringkasan_makan', { n: String(aktifMakan.length) })}
          </T>
        )}
        {aktifMakan.map((j) => (
          <View key={j.id} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: W.kuning }} />
            <View style={{ width: 6 }} />
            <T style={{ color: 'rgba(255,255,255,0.88)', fontSize: 11.5, fontWeight: '600' }}>
              {`${j.jam}  ${namaJadwal(j)}`}
            </T>
          </View>
        ))}
        <View style={{ height: 4 }} />
        <T style={{ color: pengaturan.streakAktif ? W.limau : 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '700' }}>
          {pengaturan.streakAktif
            ? t('pengingat_ringkasan_streak', { jam: pengaturan.jamStreak })
            : t('pengingat_ringkasan_streak_off')}
        </T>
      </View>

      <Tombol
        onTap={loading ? undefined : simpan}
        loading={loading}
        disabled={loading}
        warna={W.kuning}
        warnaTeks={W.hijauTua}
        ikon="save"
        style={{ alignSelf: 'stretch' }}
      >
        {t('pengingat_simpan')}
      </Tombol>
      <View style={{ height: 10 }} />
      <TombolGaris
        onTap={loadingUji ? undefined : uji}
        warna={W.kuning}
        ikon="notifications-active"
        style={{ alignSelf: 'stretch', opacity: loadingUji ? 0.6 : 1 }}
      >
        {t('pengingat_uji')}
      </TombolGaris>
    </ScrollView>
  );
};

export const PengingatPanel = () => (
  <PanelKerangka
    warna="#153E5C"
    warnaLencana={W.kuning}
    warnaIkon={W.teks}
    warnaLabel={W.kuning}
    warnaTeksLabel={W.teks}
    warnaPanah="#FFFFFF"
    ikon="notifications-active"
    judul={t('pengingat_judul')}
  >
    <MuatData<{ pengaturan: PengaturanPengingat; izin: boolean }>
      ambil={async () => ({ pengaturan: await bacaPengingat(), izin: await izinNotifikasiSekarang() })}
      warnaLoading="#FFFFFF"
      builder={(awal) => <FormPengingat awal={awal} />}
    />
  </PanelKerangka>
);
