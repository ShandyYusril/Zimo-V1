import React, { useMemo, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as ImagePicker from 'expo-image-picker';

import { useApp } from '../context';
import { KotakDialog } from '../context';
import { t } from '../i18n';
import { daftarMakanan, kenaliMakanan, namaMakanan, simpanMakanan } from '../services/beranda';
import { SEHARI } from '../services/pramuat';
import { siapkanBase64Foto } from '../services/foto';
import { FONT, W, judul } from '../theme';
import type { BerandaModel, HasilMakan, Makanan } from '../types';
import { BouncyTap, IkonNama, T, Tombol } from '../ui';
import { MuatData, PanelKerangka } from '../widgets';
import { jenisMakanSekarang } from './umum';

type Baris = { id: number; nama: string; gram: string };

let seqBaris = 0;
const barisBaru = (nama = '', gram?: number): Baris => ({ id: ++seqBaris, nama, gram: gram != null ? String(gram) : '' });

const DialogJenis = ({ pilih, onPilih }: { pilih: string; onPilih: (v: 'sarapan' | 'berat' | 'camilan') => void }) => {
  const { tutupDialog } = useApp();
  return (
    <KotakDialog
      judul={t('jenis_makan')}
      aksi={[
        { teks: t('jenis_sarapan'), onTap: () => { tutupDialog(); onPilih('sarapan'); } },
        { teks: t('jenis_berat'), onTap: () => { tutupDialog(); onPilih('berat'); } },
        { teks: t('jenis_camilan'), onTap: () => { tutupDialog(); onPilih('camilan'); } },
        { teks: t('batal'), onTap: () => tutupDialog() },
      ]}
    />
  );
};

// Bottom sheet pilih sumber foto: sama seperti versi lama (ikon + teks di bawah)
const PilihSumberFoto = () => {
  const { tutupPanel } = useApp();
  const baris = (ikon: IkonNama, teks: string, sumber: 'galeri' | 'kamera') => (
    <Pressable
      onPress={() => tutupPanel(sumber)}
      android_ripple={{ color: 'rgba(0,0,0,0.08)' }}
      style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 17 }}
    >
      <MaterialIcons name={ikon} size={24} color={W.teks} />
      <View style={{ width: 18 }} />
      <T style={{ fontSize: 16, fontWeight: '500', color: W.teks }}>{teks}</T>
    </Pressable>
  );
  return (
    <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 25, borderTopRightRadius: 25, paddingTop: 10, paddingBottom: 26 }}>
      {baris('photo-library', t('galeri'), 'galeri')}
      {baris('photo-camera', t('kamera'), 'kamera')}
    </View>
  );
};

const FormMakan = ({ daftar, energiHariIni }: { daftar: Makanan[]; energiHariIni: number }) => {
  const { bukaPanel, showSnack, showDialog, tutupDialog, tutupPanel } = useApp();
  const [menu, setMenu] = useState('');
  const [baris, setBaris] = useState<Baris[]>(() => [barisBaru(), barisBaru()]);
  const [jenis, setJenis] = useState<'sarapan' | 'berat' | 'camilan'>(jenisMakanSekarang());
  const [foto, setFoto] = useState<string | null>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mengenali, setMengenali] = useState(false);
  const [hasil, setHasil] = useState<HasilMakan | null>(null);
  const seq = useRef(0);

  const sekarang = useMemo(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
  }, []);

  const ubahBaris = (id: number, patch: Partial<Baris>) =>
    setBaris((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  // AI menebak bahan & berat dari foto, hasilnya mengisi baris
  const kenali = async (b64: string) => {
    setMengenali(true);
    const [items, error] = await kenaliMakanan(b64);
    setMengenali(false);
    if (error != null) return showSnack(error);
    if (items == null || items.length === 0) return showSnack(t('kenali_kosong'));
    setBaris(items.map((i) => ({ id: ++seq.current + 10000, nama: i.nama, gram: String(i.gram) })));
  };

  const ambilFoto = async (sumber: 'galeri' | 'kamera') => {
    try {
      if (sumber === 'kamera') {
        const izin = await ImagePicker.requestCameraPermissionsAsync();
        if (!izin.granted) return showSnack(t('foto_gagal'));
      } else {
        const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!izin.granted) return showSnack(t('foto_gagal'));
      }
      const res =
        sumber === 'kamera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8, base64: false })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, base64: false });
      if (res.canceled || !res.assets?.[0]) return;
      const aset = res.assets[0];
      setFoto(aset.uri);
      const b64 = await siapkanBase64Foto(aset.uri, aset.width, aset.height, 900, 0.65);
      setBase64(b64);
      if (b64 != null) await kenali(b64);
      else showSnack(t('foto_gagal'));
    } catch {
      showSnack(t('foto_gagal'));
    }
  };

  const pilihSumber = async () => {
    const sumber = await bukaPanel<'galeri' | 'kamera'>(<PilihSumberFoto />);
    if (sumber === 'galeri' || sumber === 'kamera') await ambilFoto(sumber);
  };

  const simpan = async () => {
    const items = baris
      .map((b) => ({ nama: b.nama.trim(), gram: parseInt(b.gram, 10) || 0 }))
      .filter((b) => b.nama.length > 0 && b.gram > 0);
    if (items.length === 0) return showSnack(t('isi_makanan'));
    setLoading(true);
    const [h, error] = await simpanMakanan(jenis, menu.trim(), items);
    setLoading(false);
    if (h != null) setHasil(h);
    if (error != null) return showSnack(error);
    if (h != null && h.peringatanAlergi.length > 0) {
      showDialog(
        <KotakDialog
          ikon="⚠️"
          judul={t('peringatan_alergi')}
          isi={t('alergi_isi', { a: h.peringatanAlergi.join(', ') })}
          aksi={[{ teks: 'OK', onTap: () => tutupDialog() }]}
        />,
      );
    }
  };

  const mini = (ikon: 'image' | 'keyboard', label: string, onTap: () => void) => (
    <BouncyTap onTap={onTap}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: W.hijauTua, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name={ikon} color="#FFFFFF" size={24} />
        </View>
        <T style={{ fontSize: 11, fontWeight: '700' }}>{label}</T>
      </View>
    </BouncyTap>
  );

  if (hasil != null) {
    const h = hasil;
    const total = h.karbo * 4 + h.lemak * 9 + h.protein * 4;
    const bagi = (kalori: number) => (total <= 0 ? 1 : Math.min(100, Math.max(1, Math.round((kalori / total) * 100))));
    const legenda = (warna: string, teks: string) => (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: warna }} />
        <View style={{ width: 4 }} />
        <T style={{ fontSize: 10.5, fontWeight: '600' }}>{teks}</T>
      </View>
    );
    return (
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <T style={judul(54, W.biru)}>{String(h.kalori)}</T>
            <View style={{ width: 6 }} />
            <T style={{ ...judul(22, W.abuTua), marginBottom: 10 }}>{t('kkal')}</T>
          </View>
          <View style={{ height: 8, borderRadius: 4, overflow: 'hidden', flexDirection: 'row' }}>
            <View style={{ flex: bagi(h.karbo * 4), backgroundColor: W.emas }} />
            <View style={{ flex: bagi(h.lemak * 9), backgroundColor: W.hijau }} />
            <View style={{ flex: bagi(h.protein * 4), backgroundColor: W.biru }} />
          </View>
          <View style={{ height: 6 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {legenda(W.emas, `${t('karbo')} ${Math.round(h.karbo)} g`)}
            {legenda(W.hijau, `${t('lemak')} ${Math.round(h.lemak)} g`)}
            {legenda(W.biru, `${t('protein')} ${Math.round(h.protein)} g`)}
          </View>
          <View style={{ height: 14 }} />
          {h.items.map((it, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 5 }}>
              <T style={{ flex: 1, fontWeight: '600', fontSize: 14 }}>{`${it.nama}  ·  ${it.gram} gr`}</T>
              <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#D5D5D5' }}>
                <T style={{ fontWeight: '600', fontSize: 13 }}>{`${it.kalori} ${t('kkal')}`}</T>
              </View>
            </View>
          ))}
          {h.koin > 0 ? (
            <View style={{ paddingTop: 12 }}>
              <T style={{ color: W.hijauTua, fontWeight: '700' }}>{`🪙 ${t('dapat_koin', { n: String(h.koin) })}`}</T>
            </View>
          ) : null}
          <View style={{ height: 18 }} />
        </ScrollView>
        <View style={{ alignItems: 'center', paddingBottom: 18, paddingTop: 6 }}>
          <Tombol onTap={() => tutupPanel()}>{t('selesai')}</Tombol>
        </View>
      </View>
    );
  }

  const saranUntuk = (teks: string) => {
    const kata = teks.trim().toLowerCase();
    if (kata.length === 0) return [];
    return daftar.filter((m) => m.namaId.toLowerCase().includes(kata) || m.namaEn.toLowerCase().includes(kata)).slice(0, 4);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T style={{ color: W.abuTua, fontSize: 11.5, fontWeight: '600' }}>{`${t('hari_ini')}, ${sekarang}`}</T>
          <Pressable onPress={() => showDialog(<DialogJenis pilih={jenis} onPilih={setJenis} />)} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T style={{ color: W.abuTua, fontSize: 11.5, fontWeight: '700' }}>{t(`jenis_${jenis}`)}</T>
            <MaterialIcons name="arrow-drop-down" color={W.abuTua} />
          </Pressable>
        </View>
        <T style={{ color: W.hijau, fontSize: 11.5, fontWeight: '700' }}>{t('total_hari_ini', { n: String(energiHariIni) })}</T>
        <View style={{ height: 10 }} />
        {foto != null ? (
          <>
            <View style={{ height: 170, borderRadius: 36, overflow: 'hidden' }}>
              <Image source={{ uri: foto }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            </View>
            <View style={{ paddingTop: 6 }}>
              <T style={{ fontSize: 10.5, color: W.abuTua, fontWeight: '500' }}>{t(mengenali ? 'kenali_loading' : 'foto_catatan')}</T>
            </View>
            <View style={{ height: 8 }} />
          </>
        ) : null}
        <TextInput
          value={menu}
          onChangeText={setMenu}
          placeholder={t('nama_menu')}
          placeholderTextColor="rgba(36,165,195,0.45)"
          style={{ color: W.biru, fontFamily: FONT.bold, fontSize: 18, paddingVertical: 6 }}
        />
        <View style={{ height: 6 }} />
        {baris.map((b, i) => {
          const saran = saranUntuk(b.nama);
          return (
            <View key={b.id} style={{ paddingVertical: 5 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TextInput
                  value={b.nama}
                  onChangeText={(v) => ubahBaris(b.id, { nama: v })}
                  placeholder={t('nama_makanan')}
                  placeholderTextColor={W.abuTua}
                  style={{ flex: 1, fontFamily: FONT.med, fontSize: 14, fontWeight: '500', color: W.teks, paddingVertical: 6 }}
                />
                <View style={{ width: 84, borderWidth: 1, borderColor: '#D5D5D5', borderRadius: 8 }}>
                  <TextInput
                    value={b.gram}
                    onChangeText={(v) => ubahBaris(b.id, { gram: v })}
                    keyboardType="number-pad"
                    textAlign="center"
                    placeholder="0 gr"
                    placeholderTextColor={W.abuTua}
                    style={{ fontFamily: FONT.semi, fontSize: 14, color: W.teks, paddingVertical: 8 }}
                  />
                </View>
                {baris.length > 1 ? (
                  <Pressable hitSlop={6} onPress={() => setBaris((bs) => bs.filter((x) => x.id !== b.id))} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                    <MaterialIcons name="close" size={18} color={W.abuTua} />
                  </Pressable>
                ) : null}
              </View>
              {saran.length > 0 && !(saran.length === 1 && namaMakanan(saran[0]) === b.nama) ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {saran.map((m) => (
                    <Pressable
                      key={m.id}
                      onPress={() => ubahBaris(b.id, { nama: namaMakanan(m) })}
                      style={{ paddingHorizontal: 8, paddingVertical: 4, marginRight: 4, marginTop: 2, borderRadius: 8, backgroundColor: W.abu }}
                    >
                      <T style={{ fontSize: 11, fontWeight: '600' }}>{namaMakanan(m)}</T>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}
        <Pressable onPress={() => setBaris((bs) => [...bs, barisBaru()])} style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 8 }}>
          <MaterialIcons name="add-circle-outline" size={18} color={W.abuTua} />
          <View style={{ width: 6 }} />
          <T style={{ color: W.abuTua, fontWeight: '700', fontSize: 13 }}>{t('menu_tambahan')}</T>
        </Pressable>
        <View style={{ height: 12 }} />
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 4, paddingBottom: 18 }}>
        {mini('image', t('galeri'), pilihSumber)}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Tombol onTap={loading || mengenali ? undefined : simpan} loading={loading} disabled={loading || mengenali}>
            {`${t(foto != null ? 'analisis' : 'lanjut')}  ›`}
          </Tombol>
        </View>
        {mini('keyboard', t('ketik'), () => { setFoto(null); setBase64(null); setMengenali(false); })}
      </View>
    </KeyboardAvoidingView>
  );
};

export const MakanPanel = ({ data }: { data: BerandaModel }) => (
  <PanelKerangka
    warna="#FFFFFF"
    warnaLencana="#FFFFFF"
    warnaIkon={W.hijau}
    warnaLabel={W.hijau}
    warnaTeksLabel="#FFFFFF"
    warnaPanah={W.hijau}
    warnaTepi={W.hijau}
    ikon="add"
    judul={t('makan')}
  >
    <MuatData<Makanan[]>
      kunci="makanan"
      segar={SEHARI}
      ambil={daftarMakanan}
      builder={(daftar) => <FormMakan daftar={daftar} energiHariIni={Math.round(data.asupan.energi)} />}
    />
  </PanelKerangka>
);
