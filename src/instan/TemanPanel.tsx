import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { useApp } from '../context';
import { t } from '../i18n';
import { ambilTeman, cariPengguna, jawabPermintaan, mintaTeman } from '../services/instan';
import { FONT, W } from '../theme';
import type { PenggunaSosial, RingkasanTeman, StatusTeman } from '../types';
import { T } from '../ui';
import { MuatData, PanelKerangka } from '../widgets';
import { inisialNama, warnaAvatar } from './utils';

const Avatar = ({ pengguna, ukuran = 42 }: { pengguna: PenggunaSosial; ukuran?: number }) => {
  const warna = warnaAvatar(pengguna.id);
  return (
    <View
      style={{
        width: ukuran,
        height: ukuran,
        borderRadius: ukuran / 2,
        backgroundColor: warna.latar,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T style={{ fontFamily: FONT.bold, fontSize: ukuran * 0.34, color: warna.teks }}>
        {inisialNama(pengguna.nama, pengguna.namaKarakter)}
      </T>
    </View>
  );
};

const IsiTeman = ({
  data,
  muatUlang,
  onBerubah,
}: {
  data: RingkasanTeman;
  muatUlang: () => Promise<void>;
  onBerubah: () => void;
}) => {
  const { tutupPanel, showSnack } = useApp();
  const [kueri, setKueri] = useState('');
  const [mencari, setMencari] = useState(false);
  const [hasilCari, setHasilCari] = useState<PenggunaSosial[]>([]);
  const [sudahCari, setSudahCari] = useState(false);
  const [sibuk, setSibuk] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const urutan = useRef(0);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    const q = kueri.trim();
    if (q.length < 2) {
      setHasilCari([]);
      setSudahCari(false);
      setMencari(false);
      return;
    }
    const id = ++urutan.current;
    timer.current = setTimeout(async () => {
      setMencari(true);
      try {
        const hasil = await cariPengguna(q);
        if (id !== urutan.current) return;
        setHasilCari(hasil);
        setSudahCari(true);
      } catch (e: any) {
        if (id !== urutan.current) return;
        setHasilCari([]);
        setSudahCari(true);
        showSnack(String(e?.message ?? t('teman_cari_gagal')));
      } finally {
        if (id === urutan.current) setMencari(false);
      }
    }, 380);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [kueri, showSnack]);

  const tambah = async (pengguna: PenggunaSosial) => {
    if (sibuk != null) return;
    setSibuk(pengguna.id);
    try {
      const status = await mintaTeman(pengguna.id);
      const nama = pengguna.namaKarakter || pengguna.nama;
      if (status === 'teman') {
        showSnack(t('teman_berhasil_tambah', { nama }));
        setHasilCari((hs) => hs.map((h) => (h.id === pengguna.id ? { ...h, status: 'teman' } : h)));
      } else if (status === 'menunggu') {
        showSnack(t('teman_permintaan_terkirim', { nama }));
        setHasilCari((hs) => hs.map((h) => (h.id === pengguna.id ? { ...h, status: 'menunggu' } : h)));
      } else if (status === 'masuk') {
        showSnack(t('teman_permintaan_diterima_otomatis', { nama }));
        setHasilCari((hs) => hs.map((h) => (h.id === pengguna.id ? { ...h, status: 'teman' } : h)));
      }
      await muatUlang();
      onBerubah();
    } catch (e: any) {
      showSnack(String(e?.message ?? t('teman_gagal_tambah')));
    } finally {
      setSibuk(null);
    }
  };

  const jawab = async (pengguna: PenggunaSosial, terima: boolean) => {
    if (sibuk != null) return;
    setSibuk(pengguna.id);
    try {
      await jawabPermintaan(pengguna.id, terima);
      showSnack(
        terima ? t('teman_diterima', { nama: pengguna.namaKarakter || pengguna.nama }) : t('teman_ditolak'),
      );
      setHasilCari((hs) => hs.map((h) => (h.id === pengguna.id ? { ...h, status: terima ? 'teman' : 'none' } : h)));
      await muatUlang();
      onBerubah();
    } catch (e: any) {
      showSnack(String(e?.message ?? t('teman_gagal_jawab')));
    } finally {
      setSibuk(null);
    }
  };

  const tombolAksi = (pengguna: PenggunaSosial, status: StatusTeman | undefined) => {
    if (sibuk === pengguna.id) {
      return (
        <View style={{ width: 78, height: 34, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="small" color={W.kuning} />
        </View>
      );
    }
    if (status === 'teman') {
      return (
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
          <MaterialIcons name="check-circle" size={17} color={W.limau} />
          <T style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700', marginLeft: 4 }}>{t('teman_status_teman')}</T>
        </View>
      );
    }
    if (status === 'menunggu') {
      return (
        <View style={{ paddingHorizontal: 9, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.16)', justifyContent: 'center' }}>
          <T style={{ color: '#FFFFFF', fontSize: 10.5, fontWeight: '700' }}>{t('teman_menunggu')}</T>
        </View>
      );
    }
    if (status === 'masuk') {
      return (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable
            onPress={() => jawab(pengguna, true)}
            style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: W.kuning, alignItems: 'center', justifyContent: 'center', marginRight: 6 }}
          >
            <MaterialIcons name="check" size={19} color={W.teks} />
          </Pressable>
          <Pressable
            onPress={() => jawab(pengguna, false)}
            style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}
          >
            <MaterialIcons name="close" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      );
    }
    return (
      <Pressable
        onPress={() => tambah(pengguna)}
        style={{ flexDirection: 'row', alignItems: 'center', height: 34, borderRadius: 17, backgroundColor: W.kuning, paddingHorizontal: 11 }}
      >
        <MaterialIcons name="person-add-alt-1" size={15} color={W.teks} />
        <T style={{ color: W.teks, fontWeight: '700', fontSize: 11, marginLeft: 4 }}>{t('teman_tambah')}</T>
      </Pressable>
    );
  };

  const barisPengguna = (pengguna: PenggunaSosial, status: StatusTeman | undefined, onPress?: () => void) => (
    <Pressable
      key={pengguna.id}
      onPress={onPress}
      disabled={onPress == null}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: pressed ? 'rgba(255,255,255,0.19)' : 'rgba(255,255,255,0.12)',
        borderRadius: 18,
        paddingHorizontal: 11,
        paddingVertical: 9,
        marginTop: 8,
      })}
    >
      <Avatar pengguna={pengguna} />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13.5 }} numberOfLines={1}>
          {pengguna.nama}
        </T>
        <T style={{ color: 'rgba(255,255,255,0.64)', fontWeight: '600', fontSize: 10.5, marginTop: 1 }} numberOfLines={1}>
          {pengguna.namaKarakter ? `@${pengguna.namaKarakter}` : pengguna.email ?? ''}
        </T>
      </View>
      {onPress != null ? (
        <MaterialIcons name="chat-bubble-outline" size={20} color={W.kuning} style={{ marginLeft: 8 }} />
      ) : (
        tombolAksi(pengguna, status)
      )}
    </Pressable>
  );

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
      <T style={{ color: 'rgba(255,255,255,0.82)', fontSize: 11.5, fontWeight: '600', lineHeight: 16.5 }}>
        {t('teman_sub')}
      </T>
      {data.mode === 'lokal' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,230,0,0.16)', borderRadius: 13, paddingHorizontal: 10, paddingVertical: 7, marginTop: 9 }}>
          <MaterialIcons name="info-outline" size={15} color={W.kuning} />
          <T style={{ flex: 1, color: W.kuning, fontSize: 10, fontWeight: '600', marginLeft: 6, lineHeight: 14 }}>
            {t('teman_mode_lokal')}
          </T>
        </View>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#FFFFFF',
          borderRadius: 18,
          paddingHorizontal: 12,
          height: 44,
          marginTop: 12,
        }}
      >
        <MaterialIcons name="search" size={20} color={W.abuTua} />
        <TextInput
          value={kueri}
          onChangeText={setKueri}
          placeholder={t('teman_cari_ph')}
          placeholderTextColor={W.abuTua}
          style={{ flex: 1, fontFamily: FONT.med, fontSize: 12.5, color: W.teks, marginLeft: 7, paddingVertical: 0 }}
          returnKeyType="search"
          autoCapitalize="none"
        />
        {mencari ? <ActivityIndicator size="small" color={W.hijauTua} /> : null}
        {kueri !== '' && !mencari ? (
          <Pressable onPress={() => setKueri('')} hitSlop={8}>
            <MaterialIcons name="cancel" size={19} color={W.abu} />
          </Pressable>
        ) : null}
      </View>

      {sudahCari ? (
        <View style={{ marginTop: 10 }}>
          <T style={{ color: W.kuning, fontWeight: '700', fontSize: 12 }}>{t('teman_hasil_cari')}</T>
          {hasilCari.length === 0 ? (
            <View style={{ backgroundColor: 'rgba(0,0,0,0.14)', borderRadius: 16, padding: 14, marginTop: 7 }}>
              <T style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11.5, fontWeight: '600', textAlign: 'center' }}>
                {t('teman_cari_kosong')}
              </T>
            </View>
          ) : (
            hasilCari.map((u) => barisPengguna(u, u.status ?? 'none'))
          )}
        </View>
      ) : null}

      {data.permintaan.length > 0 ? (
        <View style={{ marginTop: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T style={{ color: W.kuning, fontWeight: '700', fontSize: 12.5 }}>{t('teman_permintaan')}</T>
            <View style={{ backgroundColor: W.merah, borderRadius: 9, paddingHorizontal: 6, paddingVertical: 1, marginLeft: 6 }}>
              <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 9.5 }}>{data.permintaan.length}</T>
            </View>
          </View>
          {data.permintaan.map((u) => (
            <View key={u.id}>{barisPengguna(u, 'masuk')}</View>
          ))}
        </View>
      ) : null}

      <View style={{ marginTop: 16 }}>
        <T style={{ color: W.kuning, fontWeight: '700', fontSize: 12.5 }}>
          {`${t('teman_temanmu')}  ·  ${data.teman.length}`}
        </T>
        {data.teman.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 22 }}>
            <MaterialIcons name="people-outline" size={38} color="rgba(255,255,255,0.5)" />
            <T style={{ color: 'rgba(255,255,255,0.74)', fontSize: 11.5, fontWeight: '600', textAlign: 'center', marginTop: 7, lineHeight: 16 }}>
              {t('teman_kosong')}
            </T>
          </View>
        ) : (
          data.teman.map((u) => barisPengguna(u, 'teman', () => tutupPanel(u)))
        )}
      </View>
    </ScrollView>
  );
};

export const TemanPanel = ({ onBerubah }: { onBerubah: () => void }) => (
  <PanelKerangka
    warna="#3F6B4C"
    warnaLencana={W.kuning}
    warnaIkon={W.hijauTua}
    warnaLabel={W.kuning}
    warnaTeksLabel={W.teks}
    ikon="people-alt"
    judul={t('teman_judul')}
    tinggi={0.8}
  >
    <MuatData<RingkasanTeman>
      kunci="teman"
      ambil={ambilTeman}
      warnaLoading="#FFFFFF"
      builder={(data, muatUlang) => <IsiTeman data={data} muatUlang={muatUlang} onBerubah={onBerubah} />}
    />
  </PanelKerangka>
);
