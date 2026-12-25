import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BAHU, bahanGaris, bahanKulit, buatTulang, jariBadan, jaringBadan, perbaruiTulang, PINGGUL, PIPIH } from './badan';

// Model 3D Zimo, dibangun dari kode (tanpa file model/tekstur) supaya ringan dan jalan di expo-gl.
// Ukuran mengikuti gambar 2D 192 x 304: 1 satuan = 100 piksel, kaki di y = 0, wajah menghadap +z.

const HIJAU = '#B1FEDA';
const HITAM = '#151515';
const LEHER = 1.55;
// Kepala seperti jamur: kubah tinggi di atas, lebar dan agak datar di bawah
const KEPALA = { y: 0.61, rx: 0.885, atas: 0.84, bawah: 0.69, rz: 0.81 };

export type Reaksi = 'kaget' | 'lambai' | 'semangat' | 'jempol';

// Bentuk badan menurut status gizi: [lebar, tinggi, tebal depan-belakang]
const BENTUK: Record<string, [number, number, number]> = {
  kurus: [0.72, 1.05, 0.72],
  normal: [1, 1, 1],
  berlebih: [1.2, 1.01, 1.28],
  obesitas: [1.42, 1.02, 1.56],
};

type Permukaan = (x: number, y: number) => number;

const zBadan: Permukaan = (x, y) => PIPIH * Math.sqrt(Math.max(0.0001, jariBadan(y) ** 2 - x * x));
// Lebar kepala (0..1) menurut tinggi
const lebarKepala = (y: number): number => {
  const v = y - KEPALA.y;
  const p = v > 0 ? 2.1 : 2.45;
  return Math.max(0, 1 - (Math.abs(v) / (v > 0 ? KEPALA.atas : KEPALA.bawah)) ** p) ** (1 / p);
};
const zKepala: Permukaan = (x, y) => KEPALA.rz * Math.sqrt(Math.max(0.0001, lebarKepala(y) ** 2 - (x / KEPALA.rx) ** 2));

const buatKepala = (): THREE.BufferGeometry => {
  const p: THREE.Vector2[] = [];
  const N = 44;
  for (let i = 0; i <= N; i++) {
    const c = -Math.cos((i / N) * Math.PI);
    const y = KEPALA.y + c * (c > 0 ? KEPALA.atas : KEPALA.bawah);
    p.push(new THREE.Vector2(i === 0 || i === N ? 0 : lebarKepala(y) * KEPALA.rx, y));
  }
  const g = new THREE.LatheGeometry(p, 64);
  g.scale(1, 1, KEPALA.rz / KEPALA.rx);
  return g;
};

// Selubung mengikuti badan, untuk baju
const selubung = (y0: number, y1: number, tebal: number, n = 18): THREE.LatheGeometry => {
  const p: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    p.push(new THREE.Vector2(jariBadan(y) + tebal, y));
  }
  return new THREE.LatheGeometry(p, 48);
};

// Tempelan yang mengikuti lengkung permukaan (perut, pipi, mulut)
const tempelan = (z: Permukaan, cx: number, cy: number, rx: number, ry: number, naik: number, bawahSaja = false): THREE.BufferGeometry => {
  const g = new THREE.RingGeometry(0.001, 1, 36, 6, bawahSaja ? Math.PI : 0, bawahSaja ? Math.PI : Math.PI * 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = cx + pos.getX(i) * rx;
    const y = cy + pos.getY(i) * ry;
    pos.setXYZ(i, x, y, z(x, y) + naik);
  }
  g.computeVertexNormals();
  return g;
};

const garisWajah = (titik: [number, number][], tebal: number, naik = 0.005, ruas = 24): THREE.TubeGeometry =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(titik.map(([x, y]) => new THREE.Vector3(x, y, zKepala(x, y) + naik))),
    ruas,
    tebal,
    10,
  );

const kotakBulat = (w: number, h: number, d: number, r: number): THREE.ExtrudeGeometry => {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -d / 2);
  return g;
};

// Kotak punya normal terpisah di tiap sudut, garis tepinya jadi retak. Satukan dulu titiknya.
const tanpaSudut = (geo: THREE.BufferGeometry): THREE.BufferGeometry => {
  const g = geo.clone();
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const satu = mergeVertices(g, 0.001);
  satu.computeVertexNormals();
  return satu;
};

// Cahaya utama dari kiri atas, cahaya tepi dari belakang supaya lengkung badan terbaca
export const pasangLampu = (scene: THREE.Scene) => {
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#7FD9BC', 1.75));
  for (const [warna, kuat, x, y, z] of [
    ['#FFF4DC', 2.1, -2.6, 4.4, 4],
    ['#D6F7FF', 1.5, 3.2, 2.6, -2.8],
  ] as const) {
    const l = new THREE.DirectionalLight(warna, kuat);
    l.position.set(x, y, z);
    scene.add(l);
  }
};

export interface ModelZimo {
  akar: THREE.Group;
  aturBaju: (kode: string[]) => void;
  aturStatus: (status?: string) => void;
  putar: (delta: number) => void;
  lepas: (kecepatan: number) => void;
  reaksi: (jenis: Reaksi) => void;
  sapa: (aktif: boolean) => void;
  mangap: (aktif: boolean) => void; // menunggu suapan
  makan: () => void; // kunyah lalu telan
  perbarui: (dt: number) => void;
  buang: () => void;
}

export const buatZimo = (): ModelZimo => {
  const tulang = buatTulang();
  const garisKulit = bahanGaris(0.027);
  const garisTipis = bahanGaris(0.018);
  const bahan = new Map<string, THREE.MeshStandardMaterial>();
  const cat = (warna: string, kasar = 0.5, duaSisi = false): THREE.MeshStandardMaterial => {
    const kunci = `${warna}|${kasar}|${duaSisi}`;
    let m = bahan.get(kunci);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: warna, roughness: kasar, metalness: 0, side: duaSisi ? THREE.DoubleSide : THREE.FrontSide });
      bahan.set(kunci, m);
    }
    return m;
  };

  const pasang = (
    induk: THREE.Object3D,
    geo: THREE.BufferGeometry,
    m: THREE.Material,
    garis: THREE.Material | null = null,
    pos: [number, number, number] = [0, 0, 0],
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(...pos);
    if (garis) mesh.add(new THREE.Mesh(geo instanceof THREE.ExtrudeGeometry ? tanpaSudut(geo) : geo, garis));
    induk.add(mesh);
    return mesh;
  };

  // ---------- Tubuh ----------
  const akar = new THREE.Group();
  const gerak = new THREE.Group(); // lompat, gepeng, putar
  akar.add(gerak);
  const badan = new THREE.Group();
  gerak.add(badan);
  // Satu jaring untuk badan, lengan, dan kaki. Grup di bawah hanya tulang dan tempat baju menempel.
  const tubuh = pasang(gerak, jaringBadan(), bahanKulit(HIJAU, 'badan', tulang), bahanGaris(0.027, tulang));
  tubuh.traverse((o) => (o.frustumCulled = false));

  const kaki = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * PINGGUL[0], PINGGUL[1], 0);
    badan.add(g);
    return g;
  });

  // Lengan di luar grup badan: kalau ikut dilebarkan, lengan yang terangkat jadi mencong
  const kulitPolos = bahanKulit(HIJAU, 'polos');
  const jempol: THREE.Group[] = [];
  const buatLengan = (s: number) => {
    const g = new THREE.Group();
    gerak.add(g);
    // Kepalan dengan jempol. Saat lengan terangkat ke samping: sumbu x grup = atas, -y = ujung tangan
    const j = new THREE.Group();
    j.position.y = -0.52;
    j.visible = false;
    g.add(j);
    pasang(j, new THREE.SphereGeometry(1, 28, 20), kulitPolos, garisKulit).scale.set(0.205, 0.2, 0.19);
    const ibu = pasang(j, new THREE.CapsuleGeometry(0.092, 0.13, 8, 20), kulitPolos, garisKulit, [s * 0.22, 0.045, 0.02]);
    ibu.rotation.z = Math.PI / 2 - s * 0.22;
    // Lipatan jari yang menggenggam
    for (const x of [0.045, -0.045]) {
      const lipat = [-0.115, -0.06, 0].map((y) => new THREE.Vector3(s * x, y, 0.19 * Math.sqrt(1 - (x / 0.205) ** 2 - (y / 0.2) ** 2) + 0.002));
      pasang(j, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lipat), 10, 0.009, 6), cat('#1F5A49', 0.6));
    }
    jempol.push(j);
    return g;
  };
  const lenganKiri = buatLengan(-1);
  const lenganKanan = buatLengan(1);

  // ---------- Kepala ----------
  const kepala = new THREE.Group();
  kepala.position.y = LEHER;
  gerak.add(kepala);
  pasang(kepala, buatKepala(), bahanKulit(HIJAU, 'kepala'), garisKulit);

  const mata: THREE.Group[] = [];
  const mataSenyum: THREE.Mesh[] = []; // mata terpejam saat berkedip senang
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    const [x, y] = [s * 0.22, 0.61];
    g.position.set(x, y, zKepala(x, y));
    g.rotation.y = s * 0.24;
    pasang(g, new THREE.SphereGeometry(0.068, 20, 16), cat(HITAM, 0.18)).scale.set(1, 1.12, 0.5);
    pasang(g, new THREE.SphereGeometry(0.021, 12, 10), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), null, [-0.02, 0.03, 0.033]);
    kepala.add(g);
    mata.push(g);
    const pejam = pasang(kepala, garisWajah([-0.085, -0.05, 0, 0.05, 0.085].map((d, i) => [x + d, y - 0.03 + [0, 0.045, 0.062, 0.045, 0][i]]), 0.018), cat(HITAM, 0.4));
    pejam.visible = false;
    mataSenyum.push(pejam);
  }

  const senyum: [number, number][] = [[-0.135, 0.46], [-0.1, 0.39], [0, 0.355], [0.1, 0.39], [0.135, 0.46]];
  const mulutSenyum = pasang(kepala, garisWajah(senyum, 0.024), cat(HITAM, 0.4));
  const mulutBuka = new THREE.Group();
  pasang(mulutBuka, tempelan(zKepala, 0, 0.5, 0.17, 0.2, 0.008, true), new THREE.MeshBasicMaterial({ color: '#7E1F30' }));
  pasang(mulutBuka, tempelan(zKepala, 0, 0.375, 0.1, 0.06, 0.013), cat('#FF7F92', 0.35));
  const bibir: [number, number][] = [];
  for (let i = 0; i <= 12; i++) bibir.push([Math.cos((i / 12) * Math.PI) * 0.17, 0.5 - Math.sin((i / 12) * Math.PI) * 0.2]);
  pasang(mulutBuka, garisWajah([...bibir, [0, 0.49], [0.17, 0.5]], 0.014, 0.008, 60), cat(HITAM, 0.4));
  // Mulut kucing, seperti huruf w
  const mulutKucing = pasang(
    kepala,
    garisWajah([[-0.14, 0.455], [-0.105, 0.415], [-0.055, 0.41], [0, 0.45], [0.055, 0.41], [0.105, 0.415], [0.14, 0.455]], 0.018),
    cat(HITAM, 0.4),
  );
  mulutKucing.visible = false;
  mulutBuka.visible = false;
  kepala.add(mulutBuka);

  // ---------- Baju & aksesori ----------
  const pakaian = new Map<string, { bagian: THREE.Object3D[]; tegak?: { benda: THREE.Object3D; lengan: THREE.Group } }>();
  const grup = (induk: THREE.Object3D): THREE.Group => {
    const g = new THREE.Group();
    g.visible = false;
    induk.add(g);
    return g;
  };

  let sabukCelana: THREE.Object3D | null = null;
  const pembuat: Record<string, () => void> = {
    kemeja: () => {
      const g = grup(badan);
      const biru = cat('#5BB8E8', 0.7, true);
      pasang(g, selubung(0.5, 1.47, 0.055), biru, garisTipis).scale.z = PIPIH;
      const z: Permukaan = (x, y) => zBadan(x, y) + 0.058;
      // Dasi
      const dasi = new THREE.PlaneGeometry(1, 1, 4, 10);
      const p = dasi.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const v = 0.5 - p.getY(i); // 0 atas, 1 bawah
        const lebar = v < 0.82 ? 0.075 + v * 0.13 : 0.18 * (1 - (v - 0.82) / 0.18);
        const x = p.getX(i) * lebar;
        const y = 1.36 - v * 0.46;
        p.setXYZ(i, x, y, z(x, y) + 0.022);
      }
      dasi.computeVertexNormals();
      pasang(g, dasi, cat('#F29B3A', 0.55, true));
      pasang(g, new THREE.SphereGeometry(0.055, 16, 12), cat('#D97F1E', 0.55), garisTipis, [0, 1.37, z(0, 1.37) + 0.02]).scale.z = 0.6;
      for (const s of [-1, 1]) {
        const kerah = pasang(g, kotakBulat(0.25, 0.1, 0.03, 0.04), cat('#FFFFFF', 0.7), garisTipis, [s * 0.16, 1.43, z(0.16, 1.43) + 0.02]);
        kerah.rotation.set(-0.35, s * 0.35, s * 0.55);
        const lengan = grup(s < 0 ? lenganKiri : lenganKanan);
        pasang(lengan, new THREE.CapsuleGeometry(0.192, 0.16, 8, 24), biru, garisTipis, [0, -0.1, 0]);
        pakaian.get('kemeja')!.bagian.push(lengan);
      }
      for (const y of [0.8, 0.64]) pasang(g, new THREE.SphereGeometry(0.032, 12, 10), cat(HITAM), null, [0, y, z(0, y)]).scale.z = 0.5;
      pakaian.get('kemeja')!.bagian.push(g);
    },
    gaun: () => {
      const g = grup(badan);
      const pink = cat('#F48FB1', 0.65, true);
      const titik: THREE.Vector2[] = [];
      const jari = (y: number) => (y > 1 ? jariBadan(y) + 0.035 : jariBadan(1) + 0.035 + ((1 - y) / 0.6) ** 1.2 * 0.27);
      for (let i = 0; i <= 26; i++) {
        const y = 0.4 + (1.07 * i) / 26;
        titik.push(new THREE.Vector2(jari(y), y));
      }
      const geo = new THREE.LatheGeometry(titik, 72);
      const p = geo.attributes.position;
      const lipat = (x: number, zz: number, y: number) => 1 + Math.sin(Math.atan2(x, zz) * 9) * 0.055 * Math.max(0, (1 - y) / 0.6);
      for (let i = 0; i < p.count; i++) {
        const f = lipat(p.getX(i), p.getZ(i), p.getY(i));
        p.setX(i, p.getX(i) * f);
        p.setZ(i, p.getZ(i) * f);
      }
      geo.computeVertexNormals();
      pasang(g, geo, pink, garisTipis).scale.z = PIPIH;
      pasang(g, new THREE.TorusGeometry(jariBadan(1) + 0.04, 0.035, 10, 48), cat('#D85C8A', 0.6), null, [0, 1, 0]).rotation.x = Math.PI / 2;
      g.children[1].scale.y = PIPIH;
      for (let i = 0; i < 16; i++) {
        const sudut = (i / 16) * Math.PI * 2;
        const y = i % 2 === 0 ? 0.82 : 0.58;
        const r = jari(y) * lipat(Math.sin(sudut), Math.cos(sudut), y);
        const bintik = pasang(g, new THREE.SphereGeometry(0.042, 12, 10), cat('#FFFFFF', 0.7), null, [Math.sin(sudut) * r, y, Math.cos(sudut) * r * PIPIH]);
        bintik.scale.z = 0.3;
        bintik.rotation.y = sudut;
      }
      for (const s of [-1, 1]) {
        const lengan = grup(s < 0 ? lenganKiri : lenganKanan);
        pasang(lengan, new THREE.SphereGeometry(0.215, 24, 18), pink, garisTipis, [0, -0.05, 0]);
        pakaian.get('gaun')!.bagian.push(lengan);
      }
      pakaian.get('gaun')!.bagian.push(g);
    },
    celana: () => {
      const g = grup(gerak);
      pasang(g, jaringBadan(), bahanKulit('#4F8FD6', 'celana', tulang), bahanGaris(0.018, tulang, true));
      g.traverse((o) => (o.frustumCulled = false));
      const sabuk = grup(badan);
      pasang(sabuk, selubung(0.66, 0.77, 0.055, 4), cat('#2F66B0', 0.7, true), garisTipis).scale.z = PIPIH;
      pasang(sabuk, kotakBulat(0.12, 0.09, 0.03, 0.02), cat('#F4C91C', 0.3), garisTipis, [0, 0.715, zBadan(0, 0.7) + 0.07]);
      pakaian.get('celana')!.bagian.push(g, sabuk);
      sabukCelana = sabuk;
    },
    kacamata: () => {
      const g = grup(kepala);
      const y = 0.605;
      for (const s of [-1, 1]) {
        const lensa = pasang(g, kotakBulat(0.38, 0.28, 0.03, 0.11), cat('#1F1F1F', 0.12), garisTipis, [s * 0.235, y, zKepala(0.235, y) + 0.075]);
        lensa.rotation.y = s * 0.24;
        const kilau = pasang(lensa, new THREE.CapsuleGeometry(0.012, 0.08, 4, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6 }), null, [-0.08, 0.05, 0.04]);
        kilau.rotation.z = -0.9;
        const gagang = new THREE.CatmullRomCurve3([0.42, 0.6, 0.74, 0.815].map((x) => new THREE.Vector3(s * x, y + 0.03, zKepala(x, y) + 0.05)));
        pasang(g, new THREE.TubeGeometry(gagang, 16, 0.026, 8), cat(HITAM, 0.3));
      }
      pasang(g, new THREE.CapsuleGeometry(0.024, 0.08, 4, 10), cat(HITAM, 0.3), null, [0, y + 0.03, zKepala(0, y) + 0.09]).rotation.z = Math.PI / 2;
      pakaian.get('kacamata')!.bagian.push(g);
    },
    topi: () => {
      const g = grup(kepala);
      g.position.set(0, 1.33, -0.02);
      g.rotation.x = -0.05;
      const gelap = cat('#2F2F35', 0.6);
      pasang(g, new THREE.CylinderGeometry(0.56, 0.56, 0.055, 48), gelap, garisTipis);
      pasang(g, new THREE.CylinderGeometry(0.33, 0.29, 0.44, 48), gelap, garisTipis, [0, 0.24, 0]);
      pasang(g, new THREE.CylinderGeometry(0.312, 0.304, 0.12, 48), cat('#E04545', 0.6), null, [0, 0.095, 0]);
      pakaian.get('topi')!.bagian.push(g);
    },
    tas: () => {
      const g = grup(lenganKiri);
      g.position.y = -0.56;
      pasang(g, new THREE.TorusGeometry(0.15, 0.026, 10, 32), cat('#176F8A', 0.5), garisTipis, [0, -0.08, 0]);
      pasang(g, kotakBulat(0.46, 0.33, 0.15, 0.08), cat('#1F90B3', 0.45), garisTipis, [0, -0.33, 0]);
      pasang(g, kotakBulat(0.47, 0.12, 0.17, 0.05), cat('#1B7C9B', 0.45), null, [0, -0.225, 0]);
      pasang(g, new THREE.SphereGeometry(0.04, 14, 12), cat('#F4C91C', 0.25), garisTipis, [0, -0.29, 0.11]);
      pakaian.get('tas')!.bagian.push(g);
      pakaian.get('tas')!.tegak = { benda: g, lengan: lenganKiri };
    },
    koper: () => {
      const g = grup(lenganKanan);
      g.position.y = -0.58;
      pasang(g, new THREE.TorusGeometry(0.09, 0.024, 10, 28), cat('#6B4228', 0.5), garisTipis, [0, -0.08, 0]);
      pasang(g, kotakBulat(0.46, 0.34, 0.14, 0.05), cat('#94613F', 0.55), garisTipis, [0, -0.31, 0]);
      pasang(g, kotakBulat(0.47, 0.02, 0.155, 0.009), cat('#6B4228', 0.5), null, [0, -0.26, 0]);
      pasang(g, kotakBulat(0.09, 0.075, 0.03, 0.015), cat('#F4C91C', 0.25), garisTipis, [0, -0.26, 0.1]);
      pakaian.get('koper')!.bagian.push(g);
      pakaian.get('koper')!.tegak = { benda: g, lengan: lenganKanan };
    },
    cincin: () => {
      const g = grup(lenganKanan);
      g.position.y = -0.42;
      pasang(g, new THREE.TorusGeometry(0.182, 0.026, 12, 40), cat('#F4C91C', 0.2), garisTipis).rotation.x = Math.PI / 2;
      pasang(g, new THREE.OctahedronGeometry(0.078), cat('#7DE3F4', 0.08), garisTipis, [0.02, 0.01, 0.22]);
      pakaian.get('cincin')!.bagian.push(g);
    },
    lipstik: () => {
      const g = grup(kepala);
      pasang(g, tempelan(zKepala, 0, 0.462, 0.15, 0.085, 0.012, true), cat('#E8325A', 0.25));
      pasang(g, garisWajah([[-0.15, 0.468], [-0.07, 0.462], [0, 0.445], [0.07, 0.462], [0.15, 0.468]], 0.024, 0.012), cat('#E8325A', 0.25));
      pakaian.get('lipstik')!.bagian.push(g);
    },
  };

  let dipakai: string[] = [];
  let menganga = false;
  let kucing = false;
  const tampilkanMulut = (minta: boolean) => {
    const buka = minta || menganga;
    const lipstik = dipakai.includes('lipstik');
    mulutBuka.visible = buka;
    mulutKucing.visible = !buka && !lipstik && kucing;
    mulutSenyum.visible = !buka && !lipstik && !kucing;
    if (lipstik) pakaian.get('lipstik')!.bagian[0].visible = !buka;
  };

  const aturBaju = (kode: string[]) => {
    for (const p of pakaian.values()) p.bagian.forEach((b) => (b.visible = false));
    dipakai = kode.filter((k) => pembuat[k] != null);
    for (const k of dipakai) {
      if (!pakaian.has(k)) {
        pakaian.set(k, { bagian: [] });
        pembuat[k]();
      }
      pakaian.get(k)!.bagian.forEach((b) => (b.visible = true));
    }
    // Baju menutupi ikat pinggang celana
    if (dipakai.includes('celana') && (dipakai.includes('kemeja') || dipakai.includes('gaun'))) sabukCelana!.visible = false;
    tampilkanMulut(mulutBuka.visible);
  };

  // Bentuk tubuh mengikuti status gizi, kepala berubah lebih sedikit. Perubahannya bertahap (lihat perbarui)
  let tuju = BENTUK.normal;
  let bentuk: [number, number, number] | null = null;
  const aturStatus = (status?: string) => {
    tuju = BENTUK[status ?? 'normal'] ?? BENTUK.normal;
  };
  const terapkanBentuk = (perut: number) => {
    const [sx, sy, sz] = bentuk ?? tuju;
    badan.scale.set(sx * (1 + perut), sy, sz * (1 + perut * 1.6));
    kepala.position.y = LEHER * sy;
    kepala.scale.setScalar(1 + (sx - 1) * 0.25);
    for (const [g, s] of [[lenganKiri, -1], [lenganKanan, 1]] as const) {
      g.position.set(s * BAHU[0] * sx, BAHU[1] * sy, 0);
      const tebal = 1 + (sx - 1) * 0.6;
      g.scale.set(tebal, 1, tebal);
    }
  };

  // ---------- Animasi ----------
  let waktu = 0;
  let sudut = 0; // putaran dari geseran jari
  let laju = 0;
  let ditahan = false;
  let menyapa = 0; // 0..1
  let targetSapa = 0;
  let reaksiKini: { jenis: Reaksi; t: number } | null = null;
  let kunyah: number | null = null; // detik sejak suapan masuk
  const LAMA_KUNYAH = 1.7;
  let kedipBerikut = 2.5;
  const LAMA_REAKSI = 1.5;
  const DIAM = 0.8; // tangan melebar dari bawah kepala, seperti gambar asli
  // Gerakan bergantian: saat menyapa (lambai/jempol) dan saat santai (jalan, miring, kedip)
  const SAPAAN = ['lambai', 'jempolKanan', 'jempolKiri'] as const;
  const SANTAI = ['jalan', 'miring', 'kedip'] as const;
  const LAMA_SANTAI = { jalan: 2.6, miring: 2.2, kedip: 1.6 };
  type Aksi = 'jalan' | 'miring' | 'kedip';
  let ke = 0;
  let keSapa = -1;
  let aksi: Aksi | null = null;
  let sisaAksi = 0;
  let jeda = 1.2;
  let arah = 1;
  let berjalan = 0; // 0..1
  let miring = 0;
  let langkah = 0;
  const acung = [0, 0]; // jempol kiri, kanan
  const aturKucing = (v: boolean) => {
    if (kucing === v) return;
    kucing = v;
    tampilkanMulut(targetSapa > 0 || reaksiKini != null);
  };

  const lembut = (kini: number, tuju: number, dt: number, cepat: number) => kini + (tuju - kini) * (1 - Math.exp(-dt * cepat));

  const perbarui = (dt: number) => {
    waktu += dt;
    const sapaan = SAPAAN[Math.max(0, keSapa) % SAPAAN.length];
    menyapa = lembut(menyapa, sapaan === 'lambai' ? targetSapa : 0, dt, 7);

    const sibuk = targetSapa > 0 || reaksiKini != null || kunyah != null || menganga || ditahan;
    if (sibuk) {
      aksi = null;
      jeda = 0.3;
    } else if (aksi) {
      sisaAksi -= dt;
      if (sisaAksi <= 0) {
        aksi = null;
        jeda = 1.8;
      }
    } else {
      jeda -= dt;
      if (jeda <= 0) {
        aksi = SANTAI[ke++ % SANTAI.length];
        sisaAksi = LAMA_SANTAI[aksi];
        arah = -arah;
      }
    }
    aturKucing(aksi === 'miring' || aksi === 'kedip');
    berjalan = lembut(berjalan, aksi === 'jalan' ? 1 : 0, dt, 6);
    miring = lembut(miring, aksi === 'miring' || aksi === 'kedip' ? arah : 0, dt, 6);
    langkah += dt * 8.5;
    const jempolReaksi = reaksiKini?.jenis === 'jempol';
    acung[0] = lembut(acung[0], jempolReaksi || (targetSapa > 0 && sapaan === 'jempolKiri') ? 1 : 0, dt, 8);
    acung[1] = lembut(acung[1], jempolReaksi || (targetSapa > 0 && sapaan === 'jempolKanan') ? 1 : 0, dt, 8);
    bentuk = bentuk == null ? [...tuju] : [lembut(bentuk[0], tuju[0], dt, 4), lembut(bentuk[1], tuju[1], dt, 4), lembut(bentuk[2], tuju[2], dt, 4)];

    // Setelah dilepas: berputar mengikuti laju, lalu kembali menghadap depan
    if (!ditahan) {
      sudut += laju * dt;
      laju *= Math.exp(-dt * 2.4);
      if (Math.abs(laju) < 1.2) sudut = lembut(sudut, Math.round(sudut / (Math.PI * 2)) * Math.PI * 2, dt, 3);
    }

    // Lompat kecil setiap 3,2 detik
    const fase = waktu % 3.2;
    let lompat = fase < 0.62 ? Math.sin((fase / 0.62) * Math.PI) * 0.13 : 0;
    let gepeng = fase > 0.62 && fase < 0.86 ? Math.sin(((fase - 0.62) / 0.24) * Math.PI) * 0.045 : 0;
    let putaranReaksi = 0;
    let angkatKiri = 0;
    let angkatKanan = menyapa;
    let kibas = Math.sin(waktu * 9) * 0.28 * menyapa;
    let besarMata = 1;

    if (reaksiKini) {
      reaksiKini.t += dt;
      const u = Math.min(1, reaksiKini.t / LAMA_REAKSI);
      const amplop = Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.5 || 0;
      const naik = u < 0.45 ? Math.sin((u / 0.45) * Math.PI) : 0;
      lompat = naik * (reaksiKini.jenis === 'semangat' ? 0.3 : 0.2);
      gepeng = u > 0.45 && u < 0.62 ? Math.sin(((u - 0.45) / 0.17) * Math.PI) * 0.09 : 0;
      if (reaksiKini.jenis !== 'jempol') angkatKanan = Math.max(angkatKanan, amplop);
      if (reaksiKini.jenis === 'semangat') {
        angkatKiri = amplop;
        const v = Math.min(1, u / 0.5);
        putaranReaksi = (1 - (1 - v) ** 3) * Math.PI * 2;
      } else if (reaksiKini.jenis === 'kaget') {
        angkatKiri = amplop;
        besarMata = 1 + amplop * 0.35;
      }
      if (reaksiKini.jenis !== 'jempol') kibas = Math.sin(waktu * 13) * 0.3 * amplop;
      if (u >= 1) {
        reaksiKini = null;
        tampilkanMulut(targetSapa > 0);
      }
    }

    // Mengunyah: mulut buka-tutup, kepala mengangguk, lalu perut membal saat menelan
    let perut = 0;
    let angguk = 0;
    if (kunyah != null) {
      kunyah += dt;
      const u = kunyah / LAMA_KUNYAH;
      if (u < 0.75) {
        const gigit = Math.sin(kunyah * 17);
        tampilkanMulut(gigit > 0);
        angguk = Math.abs(gigit) * 0.05;
        lompat = 0;
      } else {
        tampilkanMulut(false);
        perut = Math.sin(((u - 0.75) / 0.25) * Math.PI) * 0.09;
      }
      if (u >= 1) {
        kunyah = null;
        tampilkanMulut(targetSapa > 0);
      }
    }
    terapkanBentuk(perut);

    // Jalan: kaki bergantian maju, badan naik turun dan bergoyang mengikuti langkah
    const kiriKanan = Math.sin(langkah);
    lompat = lompat * (1 - berjalan) + Math.abs(Math.cos(langkah)) * 0.05 * berjalan;
    kaki.forEach((k, i) => {
      const f = i === 0 ? kiriKanan : -kiriKanan;
      const maju = i === 0 ? Math.cos(langkah) : -Math.cos(langkah);
      k.rotation.x = -f * 0.62 * berjalan;
      k.position.y = PINGGUL[1] + Math.max(0, maju) * 0.09 * berjalan;
    });

    const napas = Math.sin(waktu * 2.5);
    const hadap = Math.sin(waktu * 0.9) * 0.3 * (1 - berjalan) * (1 - 0.6 * Math.abs(miring)) + arah * 0.62 * berjalan;
    // Lompatan dibatasi supaya topi tidak keluar dari kanvas
    const ruangTopi = dipakai.includes('topi') ? Math.max(0, 3.66 - kepala.position.y - 1.8 * kepala.scale.y) : 1;
    gerak.position.y = Math.min(lompat, ruangTopi);
    gerak.scale.set(1 + gepeng * 0.7, 1 - gepeng + napas * 0.008, 1 + gepeng * 0.7);
    gerak.rotation.y = sudut + putaranReaksi + hadap;
    gerak.rotation.z = Math.sin(waktu * 1.8) * 0.025 + kiriKanan * 0.045 * berjalan - miring * 0.05;
    kepala.rotation.z = Math.sin(waktu * 1.8 + 0.6) * 0.04 - miring * 0.17 - kiriKanan * 0.05 * berjalan;
    kepala.rotation.x = Math.sin(waktu * 1.3) * 0.03 + angguk;
    kepala.rotation.y = miring * 0.22 - hadap * 0.25 * berjalan;

    const ayun = Math.sin(waktu * 2.5) * 0.05;
    const NAIK = 2.05;
    const ACUNG = 1.6;
    // Tangan yang membawa tas diangkat lebih rendah
    const bawaTas = [dipakai.includes('tas'), dipakai.includes('koper')];
    [lenganKiri, lenganKanan].forEach((l, i) => {
      const s = i === 0 ? -1 : 1;
      const batas = bawaTas[i] ? 0.35 : 1;
      const angkat = (i === 0 ? angkatKiri : angkatKanan) * batas;
      const a = bawaTas[i] ? 0 : acung[i];
      const naik = DIAM + ayun + angkat * (NAIK - DIAM) + kibas * (i === 0 ? angkatKiri : 1) * batas + berjalan * 0.12;
      l.rotation.set(
        (i === 0 ? kiriKanan : -kiriKanan) * 0.6 * berjalan * (1 - a),
        -s * (0.45 * a + 0.4 * angkat * (1 - a)),
        s * (naik + (ACUNG + Math.sin(waktu * 7) * 0.07 - naik) * a),
      );
      l.scale.y = 1 + 0.26 * angkat * (1 - a) + 0.1 * a; // lengan memanjang sedikit saat terangkat, seperti di gambar
      jempol[i].visible = a > 0.05;
      jempol[i].scale.setScalar(Math.max(0.05, a));
    });
    perbaruiTulang(tulang, badan, [lenganKiri, lenganKanan], kaki);
    for (const p of pakaian.values()) if (p.tegak) p.tegak.benda.rotation.z = -p.tegak.lengan.rotation.z + Math.sin(waktu * 2.5 + 1) * 0.05;

    // Kedip
    if (waktu > kedipBerikut + 0.14) kedipBerikut = waktu + 2.4 + Math.random() * 2.4;
    const tutup = waktu > kedipBerikut && !reaksiKini ? 0.12 : 1;
    mata.forEach((m, i) => {
      // Kedip sebelah mata, lalu dua-duanya terpejam senang saat memberi jempol
      const pejam = (aksi === 'kedip' && sisaAksi < 1.25 && sisaAksi > 0.3 && i === (arah > 0 ? 1 : 0)) || (reaksiKini?.jenis === 'jempol' && reaksiKini.t > 0.15);
      m.visible = !pejam;
      mataSenyum[i].visible = pejam;
      m.scale.set(besarMata, besarMata * tutup, 1);
    });
  };

  const buang = () => {
    akar.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    });
  };

  return {
    akar,
    aturBaju,
    aturStatus,
    putar: (delta) => {
      ditahan = true;
      laju = 0;
      sudut += delta;
    },
    lepas: (kecepatan) => {
      ditahan = false;
      laju = Math.max(-14, Math.min(14, kecepatan));
    },
    reaksi: (jenis) => {
      ditahan = false;
      kunyah = null;
      reaksiKini = { jenis, t: 0 };
      tampilkanMulut(true);
    },
    sapa: (aktif) => {
      if (aktif && targetSapa === 0) keSapa++;
      targetSapa = aktif ? 1 : 0;
      if (!reaksiKini && kunyah == null) tampilkanMulut(aktif);
    },
    mangap: (aktif) => {
      menganga = aktif;
      if (!reaksiKini && kunyah == null) tampilkanMulut(targetSapa > 0);
    },
    makan: () => {
      menganga = false;
      reaksiKini = null;
      kunyah = 0;
    },
    perbarui,
    buang,
  };
};
