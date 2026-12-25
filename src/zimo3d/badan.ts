import * as THREE from 'three';
import { JARING } from './jaring';

// Badan, lengan, dan kaki Zimo sebagai satu permukaan mulus (tanpa sambungan).
// Bentuknya dipahat di skrip/bentuk-badan.ts. Setelah mengubahnya (atau PROFIL di bawah), jalankan: npm run jaring
// Jaring digerakkan 5 tulang lewat shader: badan, lengan kiri, lengan kanan, kaki kiri, kaki kanan.

export const PIPIH = 0.88; // badan sedikit pipih dari samping
export const BAHU: [number, number] = [0.41, 1.39];
export const PINGGUL: [number, number] = [0.285, 0.44];
export const SUDUT_LENGAN = 1.05; // sudut lengan saat jaring dibuat, kira-kira di tengah rentang geraknya

// Jari-jari badan menurut tinggi, diukur dari gambar asli: buncit di tengah, mengecil ke kaki
const PROFIL: [number, number][] = [
  [0.2, 0.46],
  [0.35, 0.515],
  [0.5, 0.565],
  [0.68, 0.602],
  [0.86, 0.615],
  [1.05, 0.6],
  [1.2, 0.568],
  [1.35, 0.525],
  [1.5, 0.47],
  [1.64, 0.42],
];
export const jariBadan = (y: number): number => {
  const n = PROFIL.length;
  if (y <= PROFIL[0][0]) return PROFIL[0][1];
  if (y >= PROFIL[n - 1][0]) return PROFIL[n - 1][1];
  let i = 0;
  while (y > PROFIL[i + 1][0]) i++;
  const [y0, r0] = PROFIL[i];
  const [y1, r1] = PROFIL[i + 1];
  const lereng = (a: number, b: number) => (PROFIL[b][1] - PROFIL[a][1]) / (PROFIL[b][0] - PROFIL[a][0]);
  const h = y1 - y0;
  const m0 = lereng(Math.max(0, i - 1), i + 1) * h;
  const m1 = lereng(i, Math.min(n - 1, i + 2)) * h;
  const t = (y - y0) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * r0 + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * r1 + (t3 - t2) * m1;
};

// Isi data: posisi (int16), normal (int8), bobot tulang (uint8), bayangan lekukan (uint8), lalu urutan segitiga (uint16)
export const SKALA_POSISI = 18000; // tinggi 1,66 harus tetap di bawah 32767
const bacaJaring = (): THREE.BufferGeometry => {
  const { titik: n, segitiga, data } = JARING;
  const teks = atob(data);
  const byte = new Uint8Array(teks.length);
  for (let i = 0; i < teks.length; i++) byte[i] = teks.charCodeAt(i);
  let geser = 0;
  const ambil = (panjang: number) => byte.buffer.slice(geser, (geser += panjang));
  const mentah = new Int16Array(ambil(n * 6));
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = mentah[i] / SKALA_POSISI;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(ambil(n * 4)), 4, true));
  geo.setAttribute('bobot', new THREE.BufferAttribute(new Uint8Array(ambil(n * 4)), 4, true));
  geo.setAttribute('teduh', new THREE.BufferAttribute(new Uint8Array(ambil(n * 4)), 4, true));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(ambil(segitiga * 6)), 1));
  return geo;
};

let simpanan: THREE.BufferGeometry | null = null;
export const jaringBadan = (): THREE.BufferGeometry => (simpanan ??= bacaJaring());

export type Tulang = { value: THREE.Matrix4[] };
export const buatTulang = (): Tulang => ({ value: Array.from({ length: 5 }, () => new THREE.Matrix4()) });

const balikLengan = [-1, 1].map((s) =>
  new THREE.Matrix4().makeRotationZ(s * SUDUT_LENGAN).setPosition(s * BAHU[0], BAHU[1], 0).invert(),
);
const balikKaki = [-1, 1].map((s) => new THREE.Matrix4().makeTranslation(-s * PINGGUL[0], -PINGGUL[1], 0));

// Salin posisi grup (badan, lengan, kaki) ke shader. Kaki adalah anak dari badan.
export const perbaruiTulang = (tulang: Tulang, badan: THREE.Object3D, lengan: THREE.Object3D[], kaki: THREE.Object3D[]) => {
  const m = tulang.value;
  badan.updateMatrix();
  m[0].copy(badan.matrix);
  for (const i of [0, 1]) {
    lengan[i].updateMatrix();
    kaki[i].updateMatrix();
    m[1 + i].multiplyMatrices(lengan[i].matrix, balikLengan[i]);
    m[3 + i].multiplyMatrices(kaki[i].matrix, balikKaki[i]).premultiply(badan.matrix);
  }
};

const RANGKA = /* glsl */ `
uniform mat4 tulang[5];
attribute vec4 bobot;
mat4 rangka() {
  return tulang[0] * max(0.0, 1.0 - dot(bobot, vec4(1.0))) + tulang[1] * bobot.x + tulang[2] * bobot.y + tulang[3] * bobot.z + tulang[4] * bobot.w;
}
vec3 putarNormal(mat4 m, vec3 n) {
  mat3 r = mat3(m);
  return r * (n / vec3(dot(r[0], r[0]), dot(r[1], r[1]), dot(r[2], r[2])));
}
`;

type Jenis = 'badan' | 'kepala' | 'polos' | 'celana';

// Celana = kulit badan yang ditebalkan, dipotong di pinggang dan mata kaki. Selalu pas dan ikut melangkah.
const TEBAL_CELANA = '0.024';
const POTONG_CELANA = 'if (vAsal.y > 0.73 || vAsal.y < 0.2) discard;';

// Kulit seperti mainan vinil: gelap di lekukan, tembus cahaya di tepi, kilau lembut di atas.
// Perut dan pipi dilukis di shader supaya menyatu dengan lengkung badan.
export const bahanKulit = (warna: string, jenis: Jenis, tulang?: Tulang): THREE.MeshStandardMaterial => {
  const m = new THREE.MeshStandardMaterial({ color: warna, roughness: jenis === 'celana' ? 0.8 : 0.46, metalness: 0 });
  const lukis = {
    badan: `
      vec2 q = (vAsal.xy - vec2(0.0, 0.955)) / vec2(0.385, 0.42);
      float perut = (1.0 - smoothstep(0.97, 1.01, length(q))) * step(0.0, vAsal.z);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 1.0, 0.82), perut);
      sinar = vec3(0.03, 0.01, 0.02) * perut;
      diffuseColor.rgb *= mix(vec3(0.62, 0.93, 0.80), vec3(1.0), smoothstep(0.22, 0.52, vAsal.y));
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.40, 0.78, 0.64), vTeduh);`,
    kepala: `
      float pipi = 1.0 - smoothstep(0.86, 1.02, length((vec2(abs(vAsal.x), vAsal.y) - vec2(0.425, 0.41)) / vec2(0.158, 0.152)));
      diffuseColor.rgb *= mix(vec3(0.58, 0.92, 0.79), vec3(1.0), smoothstep(-0.06, 0.26, vAsal.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.34, 0.46), pipi * step(0.0, vAsal.z) * 0.95);
      sinar = vec3(0.30, 0.055, 0.09) * pipi * step(0.0, vAsal.z);`,
    polos: '',
    celana: `
      ${POTONG_CELANA}
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.77, 0.94), step(vAsal.y, 0.245));
      diffuseColor.rgb *= 1.0 - 0.45 * vTeduh;`,
  }[jenis];
  m.onBeforeCompile = (s) => {
    let awal = 'varying vec3 vAsal;\nvarying float vTeduh;\n';
    if (tulang) {
      s.uniforms.tulang = tulang;
      awal += `${RANGKA}attribute vec4 teduh;\n`;
      s.vertexShader = s.vertexShader
        .replace('#include <beginnormal_vertex>', 'mat4 rk = rangka();\nvec3 objectNormal = putarNormal(rk, normal);')
        .replace('#include <begin_vertex>', 'vAsal = position;\nvTeduh = teduh.x;\nvec3 transformed = (rk * vec4(position, 1.0)).xyz' + (jenis === 'celana' ? ` + normalize(objectNormal) * ${TEBAL_CELANA};` : ';'));
    } else {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAsal = position;\nvTeduh = 0.0;');
    }
    s.vertexShader = awal + s.vertexShader;
    s.fragmentShader =
      'varying vec3 vAsal;\nvarying float vTeduh;\n' +
      s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nvec3 sinar = vec3(0.0);\n${lukis}`).replace(
        '#include <opaque_fragment>',
        jenis === 'celana'
          ? '#include <opaque_fragment>'
          : `
      vec3 arah = normalize(vViewPosition);
      float tepi = pow(1.0 - clamp(dot(normal, arah), 0.0, 1.0), 2.6);
      outgoingLight += diffuseColor.rgb * tepi * (0.25 + 0.55 * smoothstep(-0.3, 0.8, normal.y)) * (1.0 - vTeduh);
      // Cahaya yang menembus kulit: sisi gelap tetap hijau segar, bukan abu-abu
      outgoingLight += diffuseColor.rgb * vec3(0.07, 0.16, 0.15) * (1.0 - 0.7 * vTeduh) + sinar;
      vec2 kaca = (normal.xy - vec2(-0.40, 0.60)) / vec2(0.21, 0.15);
      outgoingLight += vec3(0.95, 1.0, 0.97) * 0.42 * (1.0 - smoothstep(0.25, 1.0, length(kaca))) * (1.0 - vTeduh);
      #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => `zimo-${jenis}-${tulang ? 1 : 0}`;
  return m;
};

// Garis tepi: kulit luar yang hanya terlihat dari sisi belakangnya
export const bahanGaris = (tebal: number, tulang?: Tulang, celana = false): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 2,
    uniforms: { tebal: { value: tebal }, ...(tulang ? { tulang } : {}) },
    vertexShader: `uniform float tebal;
varying vec3 vAsal;
${tulang ? RANGKA : ''}
void main() {
  vAsal = position;
  vec3 a = position;
  vec3 n = normal;
  ${tulang ? 'mat4 rk = rangka(); a = (rk * vec4(a, 1.0)).xyz; n = putarNormal(rk, n);' : ''}
  ${celana ? `a += normalize(n) * ${TEBAL_CELANA};` : ''}
  vec4 p = modelViewMatrix * vec4(a, 1.0);
  p.xyz += normalize(normalMatrix * n) * tebal;
  gl_Position = projectionMatrix * p;
}`,
    fragmentShader: `varying vec3 vAsal;
void main() { ${celana ? POTONG_CELANA : ''} gl_FragColor = vec4(0.045, 0.07, 0.063, 1.0); }`,
  });
