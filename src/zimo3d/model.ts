import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Model 3D Zimo, dibangun dari kode (tanpa file model/tekstur) supaya ringan dan jalan di expo-gl.
// Ukuran mengikuti gambar 2D 192 x 304: 1 satuan = 100 piksel, kaki di y = 0, wajah menghadap +z.

const HIJAU = '#B1FEDA';
const HITAM = '#151515';
const LEHER = 1.55;
const KEPALA = { y: 2.29 - LEHER, rx: 0.84, ry: 0.77, rz: 0.76 };
const PIPIH = 0.84; // badan sedikit pipih dari samping

export type Reaksi = 'kaget' | 'lambai' | 'semangat';

// Bentuk badan menurut status gizi: [lebar, tinggi, tebal depan-belakang]
const BENTUK: Record<string, [number, number, number]> = {
  kurus: [0.72, 1.05, 0.72],
  normal: [1, 1, 1],
  berlebih: [1.2, 1.01, 1.28],
  obesitas: [1.42, 1.02, 1.56],
};

type Permukaan = (x: number, y: number) => number;

// Jari-jari badan menurut tinggi
const PROFIL: [number, number][] = [
  [0.26, 0.02],
  [0.28, 0.34],
  [0.36, 0.52],
  [0.5, 0.59],
  [0.7, 0.605],
  [0.92, 0.585],
  [1.12, 0.55],
  [1.3, 0.5],
  [1.46, 0.42],
  [1.62, 0.34],
];
const jariBadan = (y: number): number => {
  for (let i = 1; i < PROFIL.length; i++) {
    const [y1, r1] = PROFIL[i];
    const [y0, r0] = PROFIL[i - 1];
    if (y <= y1) return r0 + (r1 - r0) * Math.max(0, (y - y0) / (y1 - y0));
  }
  return PROFIL[PROFIL.length - 1][1];
};

const zBadan: Permukaan = (x, y) => PIPIH * Math.sqrt(Math.max(0.0001, jariBadan(y) ** 2 - x * x));
const zKepala: Permukaan = (x, y) =>
  KEPALA.rz * Math.sqrt(Math.max(0.0001, 1 - (x / KEPALA.rx) ** 2 - ((y - KEPALA.y) / KEPALA.ry) ** 2));

const halus = (titik: [number, number][], n = 40): THREE.Vector2[] =>
  new THREE.SplineCurve(titik.map(([y, r]) => new THREE.Vector2(r, y))).getPoints(n);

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

const garisWajah = (titik: [number, number][], tebal: number, naik = 0.005): THREE.TubeGeometry =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(titik.map(([x, y]) => new THREE.Vector3(x, y, zKepala(x, y) + naik))),
    24,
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

// Garis tepi hitam khas Zimo: kulit luar yang hanya terlihat dari sisi belakangnya
const buatGaris = (tebal: number): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 2,
    uniforms: { tebal: { value: tebal } },
    vertexShader:
      'uniform float tebal; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); p.xyz += normalize(normalMatrix * normal) * tebal; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'void main() { gl_FragColor = vec4(0.07, 0.07, 0.07, 1.0); }',
  });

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
  const garisTebal = buatGaris(0.034);
  const garisTipis = buatGaris(0.02);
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
  const kulit = cat(HIJAU, 0.42);

  const geoBadan = new THREE.LatheGeometry(halus(PROFIL), 48);
  pasang(badan, geoBadan, kulit, garisTebal).scale.z = PIPIH;
  pasang(badan, tempelan(zBadan, 0, 0.92, 0.385, 0.44, 0.008), cat('#D3FFEA', 0.55));

  for (const s of [-1, 1]) {
    pasang(badan, new THREE.CapsuleGeometry(0.235, 0.22, 8, 24), kulit, garisTebal, [s * 0.31, 0.345, 0]);
    const kaki = pasang(badan, new THREE.SphereGeometry(0.235, 24, 18), kulit, garisTebal, [s * 0.32, 0.135, 0.07]);
    kaki.scale.set(1.04, 0.58, 1.16);
  }

  // Lengan di luar grup badan: kalau ikut dilebarkan, lengan yang terangkat jadi mencong
  const buatLengan = (s: number) => {
    const g = new THREE.Group();
    g.position.set(s * 0.43, 1.33, 0);
    gerak.add(g);
    pasang(g, new THREE.CapsuleGeometry(0.158, 0.4, 8, 24), kulit, garisTebal, [0, -0.27, 0]);
    return g;
  };
  const lenganKiri = buatLengan(-1);
  const lenganKanan = buatLengan(1);

  // ---------- Kepala ----------
  const kepala = new THREE.Group();
  kepala.position.y = LEHER;
  gerak.add(kepala);
  const bola = pasang(kepala, new THREE.SphereGeometry(1, 56, 40), kulit, garisTebal, [0, KEPALA.y, 0]);
  bola.scale.set(KEPALA.rx, KEPALA.ry, KEPALA.rz);

  const mata: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    pasang(kepala, tempelan(zKepala, s * 0.43, 0.42, 0.155, 0.15, 0.007), cat('#FF9DB0', 0.6));
    const g = new THREE.Group();
    const [x, y] = [s * 0.22, 0.61];
    g.position.set(x, y, zKepala(x, y));
    g.rotation.y = s * 0.24;
    pasang(g, new THREE.SphereGeometry(0.068, 20, 16), cat(HITAM, 0.18)).scale.set(1, 1.12, 0.5);
    pasang(g, new THREE.SphereGeometry(0.021, 12, 10), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), null, [-0.02, 0.03, 0.033]);
    kepala.add(g);
    mata.push(g);
  }

  const senyum: [number, number][] = [
    [-0.13, 0.485],
    [-0.08, 0.425],
    [0, 0.4],
    [0.08, 0.425],
    [0.13, 0.485],
  ];
  const mulutSenyum = pasang(kepala, garisWajah(senyum, 0.02), cat(HITAM, 0.4));
  const mulutBuka = new THREE.Group();
  pasang(mulutBuka, tempelan(zKepala, 0, 0.5, 0.18, 0.2, 0.01, true), new THREE.MeshBasicMaterial({ color: HITAM }));
  pasang(mulutBuka, tempelan(zKepala, 0, 0.375, 0.09, 0.05, 0.016), new THREE.MeshBasicMaterial({ color: '#F58A94' }));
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

  const pembuat: Record<string, () => void> = {
    kemeja: () => {
      const g = grup(badan);
      const biru = cat('#5BB8E8', 0.7, true);
      pasang(g, selubung(0.5, 1.47, 0.035), biru, garisTipis).scale.z = PIPIH;
      const z: Permukaan = (x, y) => zBadan(x, y) + 0.04;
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
      const g = grup(badan);
      const kain = cat('#4F8FD6', 0.8, true);
      pasang(g, selubung(0.31, 0.72, 0.03), kain, garisTipis).scale.z = PIPIH;
      for (const s of [-1, 1]) {
        pasang(g, new THREE.CylinderGeometry(0.275, 0.285, 0.26, 32), kain, garisTipis, [s * 0.31, 0.32, 0]);
        pasang(g, new THREE.TorusGeometry(0.284, 0.014, 8, 40), cat('#CFE2F8', 0.8), null, [s * 0.31, 0.24, 0]).rotation.x = Math.PI / 2;
      }
      const sabuk = grup(badan);
      pasang(sabuk, selubung(0.66, 0.77, 0.055, 4), cat('#2F66B0', 0.7, true), garisTipis).scale.z = PIPIH;
      pasang(sabuk, kotakBulat(0.12, 0.09, 0.03, 0.02), cat('#F4C91C', 0.3), garisTipis, [0, 0.715, zBadan(0, 0.7) + 0.07]);
      pakaian.get('celana')!.bagian.push(g, sabuk);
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
      g.position.set(0, 1.37, -0.02);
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
      pasang(g, new THREE.TorusGeometry(0.168, 0.026, 12, 40), cat('#F4C91C', 0.2), garisTipis).rotation.x = Math.PI / 2;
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
  const tampilkanMulut = (minta: boolean) => {
    const buka = minta || menganga;
    const lipstik = dipakai.includes('lipstik');
    mulutBuka.visible = buka;
    mulutSenyum.visible = !buka && !lipstik;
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
    if (dipakai.includes('celana') && (dipakai.includes('kemeja') || dipakai.includes('gaun'))) pakaian.get('celana')!.bagian[1].visible = false;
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
      g.position.set(s * 0.43 * sx, 1.33 * sy, 0);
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
  const DIAM = 0.56;

  const lembut = (kini: number, tuju: number, dt: number, cepat: number) => kini + (tuju - kini) * (1 - Math.exp(-dt * cepat));

  const perbarui = (dt: number) => {
    waktu += dt;
    menyapa = lembut(menyapa, targetSapa, dt, 7);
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
      angkatKanan = Math.max(angkatKanan, amplop);
      if (reaksiKini.jenis === 'semangat') {
        angkatKiri = amplop;
        const v = Math.min(1, u / 0.5);
        putaranReaksi = (1 - (1 - v) ** 3) * Math.PI * 2;
      } else if (reaksiKini.jenis === 'kaget') {
        angkatKiri = amplop;
        besarMata = 1 + amplop * 0.35;
      }
      kibas = Math.sin(waktu * 13) * 0.3 * amplop;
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

    const napas = Math.sin(waktu * 2.5);
    gerak.position.y = lompat;
    gerak.scale.set(1 + gepeng * 0.7, 1 - gepeng + napas * 0.006, 1 + gepeng * 0.7);
    gerak.rotation.y = sudut + putaranReaksi + Math.sin(waktu * 0.9) * 0.32;
    gerak.rotation.z = Math.sin(waktu * 1.8) * 0.025;
    kepala.rotation.z = Math.sin(waktu * 1.8 + 0.6) * 0.05;
    kepala.rotation.x = Math.sin(waktu * 1.3) * 0.03 + angguk;

    const ayun = Math.sin(waktu * 2.5) * 0.06;
    const NAIK = 2.05;
    // Tangan yang membawa tas diangkat lebih rendah
    const batasKiri = dipakai.includes('tas') ? 0.35 : 1;
    const batasKanan = dipakai.includes('koper') ? 0.35 : 1;
    lenganKiri.rotation.z = -(DIAM + ayun + angkatKiri * batasKiri * (NAIK - DIAM) + kibas * angkatKiri * batasKiri);
    lenganKanan.rotation.z = DIAM + ayun + angkatKanan * batasKanan * (NAIK - DIAM) + kibas * batasKanan;
    for (const p of pakaian.values()) if (p.tegak) p.tegak.benda.rotation.z = -p.tegak.lengan.rotation.z + Math.sin(waktu * 2.5 + 1) * 0.05;

    // Kedip
    if (waktu > kedipBerikut + 0.14) kedipBerikut = waktu + 2.4 + Math.random() * 2.4;
    const tutup = waktu > kedipBerikut && !reaksiKini ? 0.12 : 1;
    for (const m of mata) m.scale.set(besarMata, besarMata * tutup, 1);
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
