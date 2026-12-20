import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';

import { t } from '../i18n';
import { bunyiKlik, bunyiZimo } from '../services/suara';
import { W, judul } from '../theme';
import { T, Tombol, type IkonNama } from '../ui';
import { HasilGame } from '../widgets';
import { ZimoInteraktif } from '../zimo';

const DURASI = 40;
const BARIS = 3;
const KOLOM_TANAM = 3;
const ENERGI_MAKS = 12;
const WARNA_KUMAN = ['#E85776', '#9B7BFF', '#55D68A', '#FFCB4D'];

type JenisPenjaga = 'penembak' | 'dinding' | 'meriam';
type Spesifikasi = {
  kunci: JenisPenjaga;
  nama: string;
  desk: string;
  ikon: IkonNama;
  biaya: number;
  hp: number;
  cooldown: number;
  damage: number;
  kecepatan: number;
  ledak: boolean;
  warna: string;
  warnaTua: string;
};
type Musuh = {
  id: number;
  lane: number;
  x: number;
  hp: number;
  maxHp: number;
  ukuran: number;
  kecepatan: number;
  warna: string;
  besar: boolean;
  makan: number;
  flash: number;
};
type Peluru = { id: number; lane: number; x: number; kecepatan: number; damage: number; ledak: boolean; warna: string };
type Tanaman = {
  id: number;
  lane: number;
  kolom: number;
  jenis: JenisPenjaga;
  hp: number;
  maxHp: number;
  cooldown: number;
  denyut: number;
  tembak: number;
};
type Efek = { id: number; x: number; y: number; teks: string; warna: string; umur: number; ledak: boolean };

const SPESIFIKASI: Record<JenisPenjaga, Spesifikasi> = {
  penembak: {
    kunci: 'penembak',
    nama: 'game_disaster_penembak',
    desk: 'game_disaster_penembak_desc',
    ikon: 'gps-fixed',
    biaya: 3,
    hp: 4,
    cooldown: 28,
    damage: 1,
    kecepatan: 320,
    ledak: false,
    warna: '#8BC34A',
    warnaTua: '#3E6B1F',
  },
  dinding: {
    kunci: 'dinding',
    nama: 'game_disaster_dinding',
    desk: 'game_disaster_dinding_desc',
    ikon: 'shield',
    biaya: 2,
    hp: 9,
    cooldown: 0,
    damage: 0,
    kecepatan: 0,
    ledak: false,
    warna: '#C18A55',
    warnaTua: '#6E4B24',
  },
  meriam: {
    kunci: 'meriam',
    nama: 'game_disaster_meriam',
    desk: 'game_disaster_meriam_desc',
    ikon: 'local-fire-department',
    biaya: 5,
    hp: 4,
    cooldown: 66,
    damage: 2,
    kecepatan: 250,
    ledak: true,
    warna: '#8B6CF0',
    warnaTua: '#3C2A7A',
  },
};

const URUTAN: JenisPenjaga[] = ['penembak', 'dinding', 'meriam'];

const DEKOR = [
  { x: 0.13, y: 0.14, e: '🌼' },
  { x: 0.5, y: 0.42, e: '🌱' },
  { x: 0.67, y: 0.8, e: '🌼' },
  { x: 0.24, y: 0.68, e: '🍀' },
];

const Kuman = ({ ukuran, warna, besar, flash }: { ukuran: number; warna: string; besar: boolean; flash: number }) => {
  const d = ukuran;
  const mataW = d * 0.22;
  const mataH = d * 0.27;
  return (
    <View style={{ width: d, height: d }}>
      {besar ? (
        <View style={{ position: 'absolute', left: -5, top: -5, width: d + 10, height: d + 10, borderRadius: (d + 10) / 2, backgroundColor: 'rgba(155,123,255,0.28)' }} />
      ) : null}
      <View style={{ position: 'absolute', left: d * 0.42, top: -d * 0.1, width: d * 0.16, height: d * 0.2, borderRadius: d * 0.08, backgroundColor: warna }} />
      <View style={{ position: 'absolute', left: d * 0.42, bottom: -d * 0.1, width: d * 0.16, height: d * 0.2, borderRadius: d * 0.08, backgroundColor: warna }} />
      <View style={{ position: 'absolute', left: -d * 0.08, top: d * 0.64, width: d * 0.18, height: d * 0.14, borderRadius: d * 0.07, backgroundColor: warna }} />
      <View style={{ position: 'absolute', right: -d * 0.08, top: d * 0.22, width: d * 0.18, height: d * 0.14, borderRadius: d * 0.07, backgroundColor: warna }} />
      <View style={{ position: 'absolute', left: d * 0.1, top: d * 0.02, width: d * 0.15, height: d * 0.13, borderRadius: d * 0.06, backgroundColor: warna, transform: [{ rotate: '-38deg' }] }} />
      <View style={{ position: 'absolute', right: d * 0.1, top: d * 0.04, width: d * 0.15, height: d * 0.13, borderRadius: d * 0.06, backgroundColor: warna, transform: [{ rotate: '38deg' }] }} />
      <View style={{ position: 'absolute', left: 0, top: 0, width: d, height: d, borderRadius: d / 2, backgroundColor: warna, borderWidth: 2, borderColor: '#3A234D' }}>
        <View style={{ position: 'absolute', left: d * 0.15, top: d * 0.12, width: d * 0.24, height: d * 0.13, borderRadius: d * 0.08, backgroundColor: 'rgba(255,255,255,0.26)', transform: [{ rotate: '-22deg' }] }} />
        <View style={{ position: 'absolute', left: d * 0.17, top: d * 0.26, width: mataW, height: mataH, borderRadius: mataW, backgroundColor: '#FFFFFF' }} />
        <View style={{ position: 'absolute', right: d * 0.17, top: d * 0.26, width: mataW, height: mataH, borderRadius: mataW, backgroundColor: '#FFFFFF' }} />
        <View style={{ position: 'absolute', left: d * 0.24, top: d * 0.32, width: d * 0.09, height: d * 0.12, borderRadius: d * 0.05, backgroundColor: '#2A1F3D' }} />
        <View style={{ position: 'absolute', right: d * 0.24, top: d * 0.32, width: d * 0.09, height: d * 0.12, borderRadius: d * 0.05, backgroundColor: '#2A1F3D' }} />
        <View style={{ position: 'absolute', left: d * 0.13, top: d * 0.2, width: d * 0.2, height: d * 0.055, borderRadius: d * 0.03, backgroundColor: '#2A1F3D', transform: [{ rotate: '18deg' }] }} />
        <View style={{ position: 'absolute', right: d * 0.13, top: d * 0.2, width: d * 0.2, height: d * 0.055, borderRadius: d * 0.03, backgroundColor: '#2A1F3D', transform: [{ rotate: '-18deg' }] }} />
        <View style={{ position: 'absolute', left: d * 0.31, top: d * 0.64, width: d * 0.38, height: d * 0.14, borderRadius: d * 0.07, backgroundColor: '#2A1F3D' }}>
          <View style={{ position: 'absolute', left: d * 0.06, top: 0, width: d * 0.07, height: d * 0.075, backgroundColor: '#FFFFFF', borderRadius: 1 }} />
          <View style={{ position: 'absolute', right: d * 0.06, top: 0, width: d * 0.07, height: d * 0.075, backgroundColor: '#FFFFFF', borderRadius: 1 }} />
        </View>
        <View style={{ position: 'absolute', right: d * 0.12, bottom: d * 0.16, width: d * 0.1, height: d * 0.1, borderRadius: d * 0.05, backgroundColor: 'rgba(0,0,0,0.14)' }} />
        {besar ? (
          <View style={{ position: 'absolute', left: d * 0.32, top: -d * 0.1, width: d * 0.36, height: d * 0.16, alignItems: 'center' }}>
            <MaterialIcons name="whatshot" size={d * 0.24} color={W.kuning} />
          </View>
        ) : null}
        {flash > 0 ? <View style={{ position: 'absolute', left: 0, top: 0, width: d - 4, height: d - 4, borderRadius: (d - 4) / 2, backgroundColor: 'rgba(255,255,255,0.72)' }} /> : null}
      </View>
    </View>
  );
};

const Penjaga = ({ jenis, denyut, tembak, frame }: { jenis: JenisPenjaga; denyut: number; tembak: number; frame: number }) => {
  const ayun = Math.sin(frame * 0.12 + (jenis === 'meriam' ? 2 : 0)) * 2;
  const rekoil = tembak > 0 ? -3 : 0;
  const skala = denyut > 0 ? 1.08 : 1;

  if (jenis === 'dinding') {
    return (
      <View style={{ width: 48, height: 50, alignItems: 'center', justifyContent: 'flex-end', transform: [{ scale: skala }] }}>
        <View style={{ position: 'absolute', left: 5, bottom: 0, width: 38, height: 46, borderRadius: 19, backgroundColor: '#C18A55', borderWidth: 3, borderColor: '#6E4B24' }} />
        <View style={{ position: 'absolute', left: 9, bottom: 15, width: 8, height: 13, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.22)', transform: [{ rotate: '14deg' }] }} />
        <View style={{ position: 'absolute', left: 2, bottom: 27, width: 44, height: 14, borderRadius: 8, backgroundColor: '#8E6A40', borderWidth: 2, borderColor: '#5B3D1E' }}>
          <View style={{ position: 'absolute', left: 5, top: 3, width: 4, height: 4, borderRadius: 2, backgroundColor: '#F0D19A' }} />
          <View style={{ position: 'absolute', right: 5, top: 3, width: 4, height: 4, borderRadius: 2, backgroundColor: '#F0D19A' }} />
        </View>
        <View style={{ position: 'absolute', left: 12, bottom: 13, width: 8, height: 9, borderRadius: 4, backgroundColor: '#FFFFFF' }}>
          <View style={{ position: 'absolute', left: 2, top: 2, width: 4, height: 5, borderRadius: 2, backgroundColor: '#2B1B0D' }} />
        </View>
        <View style={{ position: 'absolute', right: 12, bottom: 13, width: 8, height: 9, borderRadius: 4, backgroundColor: '#FFFFFF' }}>
          <View style={{ position: 'absolute', left: 2, top: 2, width: 4, height: 5, borderRadius: 2, backgroundColor: '#2B1B0D' }} />
        </View>
        <View style={{ position: 'absolute', left: 18, bottom: 6, width: 12, height: 4, borderRadius: 2, backgroundColor: '#5B3D1E' }} />
        <MaterialIcons name="shield" size={15} color="#FFE27A" style={{ position: 'absolute', right: 1, top: 3 }} />
      </View>
    );
  }

  if (jenis === 'meriam') {
    return (
      <View style={{ width: 48, height: 50, alignItems: 'center', justifyContent: 'flex-end', transform: [{ rotate: `${ayun * 0.5}deg` }, { scale: skala }] }}>
        <View style={{ position: 'absolute', left: 2, top: 4, width: 18, height: 12, borderRadius: 6, backgroundColor: '#5DA83B', transform: [{ rotate: '-32deg' }] }} />
        <View style={{ position: 'absolute', right: 0, top: 6, width: 14, height: 11, borderRadius: 6, backgroundColor: '#6CB841', transform: [{ rotate: '28deg' }] }} />
        <View style={{ position: 'absolute', right: -2, bottom: 21, width: 27, height: 15, borderRadius: 8, backgroundColor: '#4C3A8F', borderWidth: 2, borderColor: '#2A1C5E', transform: [{ translateX: rekoil }] }}>
          <View style={{ position: 'absolute', right: 0, top: 2, width: 5, height: 7, borderRadius: 3, backgroundColor: '#FFD54F' }} />
        </View>
        <View style={{ position: 'absolute', left: 2, bottom: 2, width: 36, height: 36, borderRadius: 18, backgroundColor: '#8B6CF0', borderWidth: 2, borderColor: '#3C2A7A' }}>
          <View style={{ position: 'absolute', left: 6, top: 5, width: 10, height: 6, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.26)', transform: [{ rotate: '-22deg' }] }} />
          <View style={{ position: 'absolute', left: 8, top: 16, width: 7, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' }}>
            <View style={{ position: 'absolute', left: 2, top: 2, width: 3, height: 4, borderRadius: 2, backgroundColor: '#2A1C5E' }} />
          </View>
          <View style={{ position: 'absolute', right: 8, top: 16, width: 7, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' }}>
            <View style={{ position: 'absolute', left: 2, top: 2, width: 3, height: 4, borderRadius: 2, backgroundColor: '#2A1C5E' }} />
          </View>
          <View style={{ position: 'absolute', left: 6, top: 11, width: 7, height: 3, borderRadius: 2, backgroundColor: '#2A1C5E', transform: [{ rotate: '18deg' }] }} />
          <View style={{ position: 'absolute', right: 6, top: 11, width: 7, height: 3, borderRadius: 2, backgroundColor: '#2A1C5E', transform: [{ rotate: '-18deg' }] }} />
          <View style={{ position: 'absolute', left: 13, bottom: 6, width: 10, height: 3, borderRadius: 2, backgroundColor: '#2A1C5E' }} />
        </View>
        <View style={{ position: 'absolute', right: 2, top: 0, width: 8, height: 8, borderRadius: 4, backgroundColor: W.kuning }} />
      </View>
    );
  }

  return (
    <View style={{ width: 48, height: 50, alignItems: 'center', justifyContent: 'flex-end', transform: [{ rotate: `${ayun}deg` }, { scale: skala }] }}>
      <View style={{ position: 'absolute', left: 3, top: 3, width: 18, height: 12, borderRadius: 6, backgroundColor: '#5DA83B', transform: [{ rotate: '-32deg' }] }} />
      <View style={{ position: 'absolute', right: 7, top: 4, width: 15, height: 11, borderRadius: 6, backgroundColor: '#6CB841', transform: [{ rotate: '26deg' }] }} />
      <View style={{ position: 'absolute', right: 0, bottom: 15, width: 18, height: 14, borderRadius: 7, backgroundColor: '#7CB342', borderWidth: 2, borderColor: '#3E6B1F', transform: [{ translateX: rekoil }] }}>
        <View style={{ position: 'absolute', right: 2, top: 3, width: 5, height: 5, borderRadius: 3, backgroundColor: '#2F4F17' }} />
      </View>
      <View style={{ position: 'absolute', left: 2, bottom: 2, width: 36, height: 36, borderRadius: 18, backgroundColor: '#8BC34A', borderWidth: 2, borderColor: '#3E6B1F' }}>
        <View style={{ position: 'absolute', left: 6, top: 5, width: 10, height: 6, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.28)', transform: [{ rotate: '-22deg' }] }} />
        <View style={{ position: 'absolute', left: 8, bottom: 15, width: 7, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' }}>
          <View style={{ position: 'absolute', left: 2, top: 2, width: 3, height: 4, borderRadius: 2, backgroundColor: '#27304D' }} />
        </View>
        <View style={{ position: 'absolute', right: 8, bottom: 15, width: 7, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' }}>
          <View style={{ position: 'absolute', left: 2, top: 2, width: 3, height: 4, borderRadius: 2, backgroundColor: '#27304D' }} />
        </View>
        <View style={{ position: 'absolute', left: 12, bottom: 8, width: 10, height: 3, borderRadius: 2, backgroundColor: '#27304D' }} />
      </View>
    </View>
  );
};

export const BacteriaDisaster = ({ onSelesai }: { onSelesai: () => void }) => {
  const [, setTick] = useState(0);
  const paksa = () => setTick((x) => x + 1);
  const [mulai, setMulai] = useState(false);
  const [habis, setHabis] = useState(false);
  const [skorAkhir, setSkorAkhir] = useState(0);
  const [umpan, setUmpan] = useState<string | null>(null);
  const [pilih, setPilih] = useState<JenisPenjaga>('penembak');
  const umpanTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const hidup = useRef(true);
  const st = useRef({
    musuh: [] as Musuh[],
    peluru: [] as Peluru[],
    tanaman: [] as Tanaman[],
    efek: [] as Efek[],
    w: 0,
    h: 0,
    frame: 0,
    poin: 0,
    nyawa: 3,
    energi: 8,
    seq: 0,
    gelombang: 1,
    banner: 0,
    selesai: false,
  }).current;

  useEffect(() => {
    hidup.current = true;
    return () => {
      hidup.current = false;
      if (timer.current) clearInterval(timer.current);
      if (umpanTimer.current) clearTimeout(umpanTimer.current);
    };
  }, []);

  const sisa = Math.max(0, DURASI - Math.floor((st.frame * 40) / 1000));

  const beriUmpan = (teks: string) => {
    setUmpan(teks);
    if (umpanTimer.current) clearTimeout(umpanTimer.current);
    umpanTimer.current = setTimeout(() => {
      if (hidup.current) setUmpan(null);
    }, 1100);
  };

  const tambahEfek = (x: number, lane: number, teks: string, warna: string, ledak = false) => {
    const laneH = st.h / BARIS;
    st.efek.push({ id: ++st.seq, x, y: lane * laneH + laneH / 2 - 18, teks, warna, umur: 0, ledak });
    if (st.efek.length > 22) st.efek.shift();
  };

  const selesaikan = () => {
    if (st.selesai) return;
    st.selesai = true;
    if (timer.current) clearInterval(timer.current);
    setSkorAkhir(Math.min(10, Math.max(0, Math.round(st.poin / 2.2))));
    setHabis(true);
  };

  const bunuhMusuh = (m: Musuh) => {
    const i = st.musuh.findIndex((x) => x.id === m.id);
    if (i < 0) return;
    st.musuh.splice(i, 1);
    st.poin += m.besar ? 3 : 1;
    st.energi = Math.min(ENERGI_MAKS, st.energi + (m.besar ? 2 : 1));
    tambahEfek(m.x, m.lane, m.besar ? '+3' : '+1', '#FFE600');
    bunyiKlik();
  };

  const spawn = () => {
    if (st.w <= 0 || st.h <= 0 || st.musuh.length >= 18) return;
    const lane = Math.floor(Math.random() * BARIS);
    const besar = Math.random() < 0.12 + (st.gelombang - 1) * 0.04;
    const ukuran = besar ? 32 + Math.random() * 6 : 25 + Math.random() * 7;
    const hp = (besar ? 4 : 2) + Math.floor((st.gelombang - 1) * 0.7) + (Math.random() < 0.22 ? 1 : 0);
    st.musuh.push({
      id: ++st.seq,
      lane,
      x: st.w + 26,
      hp,
      maxHp: hp,
      ukuran,
      kecepatan: (besar ? 11 : 17) + Math.random() * 8 + Math.min(7, st.frame / 420),
      warna: WARNA_KUMAN[Math.floor(Math.random() * WARNA_KUMAN.length)],
      besar,
      makan: 0,
      flash: 0,
    });
  };

  const jalan = () => {
    if (!hidup.current || st.selesai || !mulai || st.h <= 0 || st.w <= 0) return;
    st.frame++;
    const sisaSekarang = DURASI - Math.floor((st.frame * 40) / 1000);
    if (sisaSekarang <= 0) {
      selesaikan();
      return;
    }

    const gel = Math.min(4, 1 + Math.floor(st.frame / 250));
    if (gel !== st.gelombang) {
      st.gelombang = gel;
      st.banner = st.frame + 55;
    }
    if (st.frame % 50 === 0) st.energi = Math.min(ENERGI_MAKS, st.energi + 1);
    const jeda = Math.max(16, 42 - Math.floor(st.frame / 45));
    if (st.frame % jeda === 0) spawn();

    const laneH = st.h / BARIS;
    const colW = st.w / (KOLOM_TANAM + 1);

    for (const m of st.musuh) {
      if (m.flash > 0) m.flash--;
      let blok: Tanaman | null = null;
      let blokX = -1;
      for (const p of st.tanaman) {
        if (p.lane !== m.lane) continue;
        const px = colW * (p.kolom + 0.5);
        if (px < m.x && m.x - px < 24 + m.ukuran * 0.28 && px > blokX) {
          blok = p;
          blokX = px;
        }
      }
      if (blok != null) {
        const target = blok;
        m.makan++;
        if (m.makan % (m.besar ? 14 : 19) === 0) {
          target.hp -= m.besar ? 2 : 1;
          target.denyut = 7;
          if (target.hp <= 0) {
            const i = st.tanaman.findIndex((p) => p.id === target.id);
            if (i >= 0) st.tanaman.splice(i, 1);
            tambahEfek(blokX, target.lane, '💔', '#FF9AA2');
            beriUmpan(t('game_disaster_dimakan'));
            bunyiZimo();
          }
        }
      } else {
        m.makan = 0;
        m.x -= m.kecepatan * 0.04;
      }
    }

    for (const p of st.tanaman) {
      if (p.denyut > 0) p.denyut--;
      if (p.tembak > 0) p.tembak--;
      const spec = SPESIFIKASI[p.jenis];
      if (spec.cooldown <= 0) continue;
      if (p.cooldown > 0) p.cooldown--;
      if (p.cooldown > 0) continue;
      const px = colW * (p.kolom + 0.5);
      const target = st.musuh
        .filter((m) => m.lane === p.lane && m.x > px + 10)
        .sort((a, b) => a.x - b.x)[0];
      if (!target) continue;
      st.peluru.push({
        id: ++st.seq,
        lane: p.lane,
        x: px + 24,
        kecepatan: spec.kecepatan,
        damage: spec.damage,
        ledak: spec.ledak,
        warna: spec.ledak ? '#FFB347' : '#E9FF7D',
      });
      p.cooldown = spec.cooldown;
      p.tembak = 5;
    }

    for (let i = st.peluru.length - 1; i >= 0; i--) {
      const p = st.peluru[i];
      p.x += p.kecepatan * 0.04;
      if (p.x > st.w + 34) {
        st.peluru.splice(i, 1);
        continue;
      }
      let kena: Musuh | null = null;
      for (const m of st.musuh) {
        if (m.lane !== p.lane) continue;
        if (p.x >= m.x - m.ukuran * 0.55 && p.x <= m.x + m.ukuran * 0.55) {
          if (kena == null || m.x < kena.x) kena = m;
        }
      }
      if (kena == null) continue;
      st.peluru.splice(i, 1);
      if (p.ledak) {
        const xLedak = kena.x;
        tambahEfek(xLedak, p.lane, '💥', '#FFB347', true);
        for (let j = st.musuh.length - 1; j >= 0; j--) {
          const m = st.musuh[j];
          if (m.lane !== p.lane) continue;
          if (Math.abs(m.x - xLedak) <= 52) {
            m.hp -= p.damage;
            m.flash = 6;
            if (m.hp <= 0) bunuhMusuh(m);
            else tambahEfek(m.x, m.lane, `-${p.damage}`, '#FFE600');
          }
        }
      } else {
        kena.hp -= p.damage;
        kena.flash = 6;
        if (kena.hp <= 0) bunuhMusuh(kena);
        else tambahEfek(kena.x, kena.lane, `-${p.damage}`, '#FFFFFF');
      }
    }

    for (let i = st.musuh.length - 1; i >= 0; i--) {
      const m = st.musuh[i];
      if (m.x < 12) {
        st.musuh.splice(i, 1);
        st.nyawa--;
        bunyiZimo();
        beriUmpan(t('game_disaster_bocor'));
        tambahEfek(24, m.lane, '💢', '#FF6B7A');
        if (st.nyawa <= 0) {
          selesaikan();
          return;
        }
      }
    }

    for (const e of st.efek) e.umur++;
    st.efek = st.efek.filter((e) => e.umur < 26);
    paksa();
  };

  const jalanRef = useRef(jalan);
  jalanRef.current = jalan;

  useEffect(() => {
    if (!mulai || habis) return;
    timer.current = setInterval(() => jalanRef.current(), 40);
    return () => {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
    };
  }, [mulai, habis]);

  const mulaiGame = () => {
    if (mulai) return;
    st.musuh = [];
    st.peluru = [];
    st.tanaman = [];
    st.efek = [];
    st.frame = 0;
    st.poin = 0;
    st.nyawa = 3;
    st.energi = 8;
    st.seq = 0;
    st.gelombang = 1;
    st.banner = 0;
    st.selesai = false;
    setPilih('penembak');
    setUmpan(null);
    setMulai(true);
  };

  const tanam = (lane: number, kolom: number) => {
    if (st.selesai) return;
    if (st.tanaman.some((p) => p.lane === lane && p.kolom === kolom)) {
      beriUmpan(t('game_disaster_penuh'));
      return;
    }
    const spec = SPESIFIKASI[pilih];
    if (st.energi < spec.biaya) {
      beriUmpan(t('game_disaster_energi_kurang'));
      bunyiZimo();
      return;
    }
    st.energi -= spec.biaya;
    st.tanaman.push({
      id: ++st.seq,
      lane,
      kolom,
      jenis: pilih,
      hp: spec.hp,
      maxHp: spec.hp,
      cooldown: 12,
      denyut: 0,
      tembak: 0,
    });
    bunyiKlik();
    paksa();
  };

  if (habis) return <HasilGame skor={skorAkhir} onSelesai={onSelesai} />;

  if (!mulai) {
    return (
      <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
        <ScrollView>
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 176, height: 176, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ position: 'absolute', width: 176, height: 176, borderRadius: 88, backgroundColor: '#2D1B45' }} />
              <View style={{ position: 'absolute', width: 138, height: 138, borderRadius: 69, backgroundColor: 'rgba(190,140,255,0.14)' }} />
              <T style={{ position: 'absolute', top: 18, left: 14, fontSize: 30, opacity: 0.9 }}>🦠</T>
              <T style={{ position: 'absolute', top: 46, right: 10, fontSize: 24, opacity: 0.8 }}>🦠</T>
              <T style={{ position: 'absolute', bottom: 26, right: 24, fontSize: 19, opacity: 0.7 }}>🦠</T>
              <ZimoInteraktif tinggi={138} mode="panggung" />
            </View>
            <View style={{ height: 3 }} />
            <T style={{ ...judul(26, W.kuning), textAlign: 'center' }}>{t('game_disaster')}</T>
            <View style={{ height: 5 }} />
            <T style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'center' }}>{t('game_disaster_intro')}</T>
            <View style={{ height: 6 }} />
            <T style={{ color: 'rgba(255,255,255,0.86)', fontSize: 12, lineHeight: 17.4, fontWeight: '600', textAlign: 'center' }}>{t('game_disaster_hint')}</T>
            <View style={{ height: 11 }} />
            <View style={{ flexDirection: 'row', alignSelf: 'stretch' }}>
              {URUTAN.map((j, idx) => {
                const spec = SPESIFIKASI[j];
                return (
                  <View key={j} style={{ flex: 1, marginLeft: idx === 0 ? 0 : 6, paddingVertical: 9, paddingHorizontal: 5, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center' }}>
                    <View style={{ width: 36, height: 36, borderRadius: 13, backgroundColor: spec.warna, alignItems: 'center', justifyContent: 'center' }}>
                      <MaterialIcons name={spec.ikon} size={21} color="#FFFFFF" />
                    </View>
                    <View style={{ height: 4 }} />
                    <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 10.5 }} numberOfLines={1}>{t(spec.nama)}</T>
                    <T style={{ color: 'rgba(255,255,255,0.7)', fontWeight: '600', fontSize: 8.5, lineHeight: 11, textAlign: 'center', marginTop: 1 }} numberOfLines={2}>{t(spec.desk)}</T>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                      <MaterialIcons name="bolt" size={12} color={W.kuning} />
                      <T style={{ color: W.kuning, fontWeight: '900', fontSize: 11 }}>{spec.biaya}</T>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        </ScrollView>
        <Tombol onTap={mulaiGame} warna={W.kuning} warnaTeks={W.hijauTua} ikon="shield" style={{ alignSelf: 'stretch' }}>
          {t('game_disaster_mulai')}
        </Tombol>
      </View>
    );
  }

  const laneH = st.h / BARIS;
  const colW = st.w / (KOLOM_TANAM + 1);
  const sisaBanner = st.banner - st.frame;

  return (
    <View style={{ flex: 1, paddingHorizontal: 18, paddingBottom: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)' }}>
          <MaterialIcons name="timer" size={17} color={sisa <= 8 ? W.kuning : '#FFFFFF'} />
          <View style={{ width: 4 }} />
          <T style={{ color: sisa <= 8 ? W.kuning : '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{String(sisa)}</T>
        </View>
        <View style={{ width: 8 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)' }}>
          <MaterialIcons name="bolt" size={17} color={W.kuning} />
          <View style={{ width: 4 }} />
          <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{String(st.energi)}</T>
        </View>
        <View style={{ width: 8 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)' }}>
          <MaterialIcons name="star" size={16} color={W.kuning} />
          <View style={{ width: 4 }} />
          <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{String(st.poin)}</T>
        </View>
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row' }}>
          {[0, 1, 2].map((i) => (
            <MaterialIcons key={i} name="favorite" size={19} color={i < st.nyawa ? '#FF6B7A' : 'rgba(255,255,255,0.24)'} style={{ marginLeft: 3 }} />
          ))}
        </View>
      </View>
      <View style={{ height: 8 }} />
      <View style={{ height: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
        <View style={{ width: `${(sisa / DURASI) * 100}%`, height: '100%', borderRadius: 99, backgroundColor: sisa <= 8 ? W.merah : W.kuning }} />
      </View>
      <View style={{ height: 8 }} />
      <View style={{ flexDirection: 'row' }}>
        {URUTAN.map((j, idx) => {
          const spec = SPESIFIKASI[j];
          const aktif = pilih === j;
          const cukup = st.energi >= spec.biaya;
          return (
            <Pressable
              key={j}
              onPress={() => {
                setPilih(j);
                bunyiKlik();
              }}
              style={{
                flex: 1,
                marginLeft: idx === 0 ? 0 : 7,
                height: 50,
                paddingHorizontal: 6,
                borderRadius: 16,
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: aktif ? 'rgba(255,230,0,0.24)' : 'rgba(255,255,255,0.11)',
                borderWidth: 2,
                borderColor: aktif ? W.kuning : 'rgba(255,255,255,0.08)',
              }}
            >
              <View style={{ width: 26, height: 26, borderRadius: 9, backgroundColor: spec.warna, alignItems: 'center', justifyContent: 'center' }}>
                <MaterialIcons name={spec.ikon} size={16} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1, marginLeft: 4 }}>
                <T style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 10 }} numberOfLines={1}>{t(spec.nama)}</T>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 1 }}>
                  <MaterialIcons name="bolt" size={11} color={cukup ? W.kuning : '#FF9AA2'} />
                  <T style={{ color: cukup ? W.kuning : '#FF9AA2', fontWeight: '900', fontSize: 10.5 }}>{spec.biaya}</T>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={{ height: 8 }} />
      <View
        style={{ flex: 1, borderRadius: 26, overflow: 'hidden' }}
        onLayout={(e) => {
          st.w = e.nativeEvent.layout.width;
          st.h = e.nativeEvent.layout.height;
          paksa();
        }}
      >
        <LinearGradient colors={['#215F3A', '#153F29', '#0C2A1A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
          {Array.from({ length: BARIS }).map((_, lane) => (
            <View key={lane} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: lane * laneH, height: laneH, backgroundColor: lane % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.07)' }}>
              {lane > 0 ? <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.12)' }} /> : null}
            </View>
          ))}
          {DEKOR.map((d, i) => (
            <T key={i} pointerEvents="none" style={{ position: 'absolute', left: `${d.x * 100}%`, top: `${d.y * 100}%`, fontSize: 13, opacity: 0.28 }}>{d.e}</T>
          ))}
          <LinearGradient pointerEvents="none" colors={['transparent', 'rgba(92,42,145,0.52)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: colW }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 5, backgroundColor: 'rgba(255,230,0,0.72)' }} />
          {Array.from({ length: BARIS }).map((_, lane) =>
            Array.from({ length: KOLOM_TANAM + 1 }).map((__, kolom) => {
              const tanamable = kolom < KOLOM_TANAM;
              const isi = st.tanaman.some((p) => p.lane === lane && p.kolom === kolom);
              return (
                <Pressable
                  key={`${lane}-${kolom}`}
                  disabled={!tanamable || isi}
                  onPress={() => tanam(lane, kolom)}
                  style={{ position: 'absolute', left: kolom * colW, top: lane * laneH, width: colW, height: laneH }}
                >
                  {tanamable ? (
                    <View pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, top: 3, bottom: 3, borderRadius: 16, borderWidth: 1, borderColor: isi ? 'transparent' : 'rgba(255,255,255,0.16)', backgroundColor: isi ? 'transparent' : 'rgba(255,255,255,0.03)', alignItems: 'center', justifyContent: 'center' }}>
                      {!isi ? <T style={{ color: 'rgba(255,255,255,0.25)', fontWeight: '900', fontSize: 21 }}>+</T> : null}
                    </View>
                  ) : null}
                </Pressable>
              );
            }),
          )}
          {st.tanaman.map((p) => {
            const px = colW * (p.kolom + 0.5);
            const py = laneH * (p.lane + 0.5);
            return (
              <View key={p.id} pointerEvents="none" style={{ position: 'absolute', left: px - 24, top: py - 29, width: 48, height: 58, alignItems: 'center', justifyContent: 'center' }}>
                <Penjaga jenis={p.jenis} denyut={p.denyut} tembak={p.tembak} frame={st.frame} />
                {p.hp < p.maxHp ? (
                  <View style={{ position: 'absolute', bottom: 0, width: 34, height: 4, borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.45)' }}>
                    <View style={{ width: `${(p.hp / p.maxHp) * 100}%`, height: '100%', borderRadius: 2, backgroundColor: p.hp / p.maxHp < 0.4 ? '#FF6B7A' : W.kuning }} />
                  </View>
                ) : null}
              </View>
            );
          })}
          {st.peluru.map((p) => {
            const d = p.ledak ? 15 : 11;
            return (
              <View key={p.id} pointerEvents="none" style={{ position: 'absolute', left: p.x - d / 2, top: laneH * (p.lane + 0.5) - (p.ledak ? 8 : 5.5), width: d, height: p.ledak ? d : 10, borderRadius: d / 2, backgroundColor: p.warna, borderWidth: 2, borderColor: p.ledak ? '#C96A1F' : '#6F9E1F' }} />
            );
          })}
          {st.musuh.map((m) => (
            <View key={m.id} pointerEvents="none" style={{ position: 'absolute', left: m.x - m.ukuran / 2, top: m.lane * laneH + laneH / 2 - m.ukuran / 2, transform: [{ translateY: m.makan > 0 ? Math.sin(st.frame * 0.9) * 1.6 : 0 }] }}>
              <Kuman ukuran={m.ukuran} warna={m.warna} besar={m.besar} flash={m.flash} />
              {m.hp < m.maxHp || m.besar ? (
                <View style={{ position: 'absolute', left: 2, right: 2, bottom: -7, height: 4, borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.45)' }}>
                  <View style={{ width: `${Math.max(0, (m.hp / m.maxHp) * 100)}%`, height: '100%', borderRadius: 2, backgroundColor: m.hp / m.maxHp < 0.4 ? '#FF6B7A' : W.kuning }} />
                </View>
              ) : null}
            </View>
          ))}
          {st.efek.map((e) => {
            const maju = e.umur / 26;
            if (e.ledak) {
              const d = 28 + maju * 48;
              return (
                <View key={e.id} pointerEvents="none" style={{ position: 'absolute', left: e.x - d / 2, top: e.y + 18 - d / 2, width: d, height: d, borderRadius: d / 2, borderWidth: 3, borderColor: e.warna, opacity: 1 - maju }} />
              );
            }
            return (
              <View key={e.id} pointerEvents="none" style={{ position: 'absolute', left: e.x - 14, top: e.y - maju * 24, opacity: 1 - maju * maju, transform: [{ scale: 1 + (1 - maju) * 0.12 }] }}>
                <T style={{ color: e.warna, fontWeight: '900', fontSize: 13, textShadowColor: 'rgba(0,0,0,0.55)', textShadowRadius: 3 }}>{e.teks}</T>
              </View>
            );
          })}
          {umpan != null ? (
            <View pointerEvents="none" style={{ position: 'absolute', top: 8, left: 0, right: 0, alignItems: 'center' }}>
              <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: '#FFFFFF', elevation: 3 }}>
                <T style={{ color: W.merahTua, fontWeight: '900', fontSize: 11 }}>{umpan}</T>
              </View>
            </View>
          ) : null}
          {sisaBanner > 0 ? (
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: st.h * 0.36, alignItems: 'center', opacity: Math.min(1, sisaBanner / 10), transform: [{ scale: 1 + Math.max(0, (sisaBanner - 38) / 90) }] }}>
              <View style={{ paddingHorizontal: 18, paddingVertical: 8, borderRadius: 18, backgroundColor: 'rgba(17,10,32,0.8)', borderWidth: 2, borderColor: W.kuning }}>
                <T style={{ ...judul(20, W.kuning) }}>{t('game_disaster_gelombang', { n: String(st.gelombang) })}</T>
              </View>
            </View>
          ) : null}
        </LinearGradient>
      </View>
    </View>
  );
};
