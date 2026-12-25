import * as THREE from 'three';
import { BAHU, jariBadan, PINGGUL, PIPIH, SUDUT_LENGAN } from '../src/zimo3d/badan';

// Pemahat badan Zimo: fungsi jarak badan, lengan, dan kaki dileburkan lalu dijadikan jaring segitiga.
// Hanya dijalankan oleh skrip/buat-jaring.js, tidak ikut masuk aplikasi.

const PANJANG_LENGAN = 0.5;

const lebur = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const jepit = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mulus = (a: number, b: number, v: number) => {
  const t = jepit((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const dTorso = (x: number, y: number, z: number): number => {
  const sisi = (Math.sqrt(x * x + (z / PIPIH) ** 2) - jariBadan(y)) * 0.92;
  return -lebur(lebur(-sisi, y - 0.37, 0.2), 1.66 - y, 0.1);
};
const SL = Math.sin(SUDUT_LENGAN);
const CL = Math.cos(SUDUT_LENGAN);
const dLengan = (ax: number, y: number, z: number): number => {
  const rx = ax - BAHU[0];
  const ry = y - BAHU[1];
  const t = jepit((rx * SL - ry * CL) / PANJANG_LENGAN);
  const px = rx - SL * PANJANG_LENGAN * t;
  const py = ry + CL * PANJANG_LENGAN * t;
  return Math.sqrt(px * px + py * py + z * z) - (0.16 + 0.014 * t);
};
const elips = (x: number, y: number, z: number, a: number, b: number, c: number): number => {
  const k0 = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2);
  const k1 = Math.sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2 + (z / (c * c)) ** 2);
  return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
};
const dKaki = (ax: number, y: number, z: number): number => {
  const dx = ax - PINGGUL[0] - 0.012;
  const dy = y - jepit(y, 0.18, 0.55);
  const betis = Math.sqrt(dx * dx + dy * dy + (z * 0.76) ** 2) - (0.186 + 0.055 * mulus(0.16, 0.46, y));
  const telapak = elips(ax - 0.294, y - 0.1, z - 0.045, 0.202, 0.115, 0.275);
  return -lebur(-lebur(betis, telapak, 0.16), y - 0.005, 0.08);
};
const dZimo = (x: number, y: number, z: number): number => {
  const ax = Math.abs(x);
  return lebur(lebur(dTorso(x, y, z), dLengan(ax, y, z), 0.09), dKaki(ax, y, z), 0.17);
};
// Kepala ikut dihitung untuk bayangan lembut di leher
const dDenganKepala = (x: number, y: number, z: number): number => Math.min(dZimo(x, y, z), elips(x, y - 2.2, z, 0.86, 0.74, 0.8));

export const buatJaring = (): THREE.BufferGeometry => {
  const S = 0.05;
  const [x0, y0, z0] = [-1.175, -0.075, -0.725];
  const [nx, ny, nz] = [48, 38, 30];
  const di = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const nilai = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) nilai[di(i, j, k)] = dZimo(x0 + i * S, y0 + j * S, z0 + k * S);

  const pos: number[] = [];
  const normal: number[] = [];
  const bobot: number[] = [];
  const teduh: number[] = [];
  const idx: number[] = [];
  const titik = new Int32Array(nx * ny * nz).fill(-1);
  const E = 0.004;
  const v = [0, 0, 0];
  const g = [0, 0, 0];
  const gradien = () => {
    const [x, y, z] = v;
    g[0] = (dZimo(x + E, y, z) - dZimo(x - E, y, z)) / (2 * E);
    g[1] = (dZimo(x, y + E, z) - dZimo(x, y - E, z)) / (2 * E);
    g[2] = (dZimo(x, y, z + E) - dZimo(x, y, z - E)) / (2 * E);
  };

  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let n = 0;
        let [sx, sy, sz] = [0, 0, 0];
        // Rata-rata titik potong pada 12 rusuk kotak
        for (let a = 0; a < 8; a++)
          for (let b = 0; b < 3; b++) {
            if (a & (1 << b)) continue;
            const c = a | (1 << b);
            const d0 = nilai[di(i + (a & 1), j + ((a >> 1) & 1), k + ((a >> 2) & 1))];
            const d1 = nilai[di(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))];
            if (d0 < 0 === d1 < 0) continue;
            const t = d0 / (d0 - d1);
            sx += (a & 1) + (b === 0 ? t : 0);
            sy += ((a >> 1) & 1) + (b === 1 ? t : 0);
            sz += ((a >> 2) & 1) + (b === 2 ? t : 0);
            n++;
          }
        if (n === 0) continue;
        v[0] = x0 + (i + sx / n) * S;
        v[1] = y0 + (j + sy / n) * S;
        v[2] = z0 + (k + sz / n) * S;
        // Tarik tepat ke permukaan supaya halus walau kotaknya besar
        for (let u = 0; u < 2; u++) {
          gradien();
          const f = dZimo(v[0], v[1], v[2]) / Math.max(0.2, g[0] ** 2 + g[1] ** 2 + g[2] ** 2);
          for (let q = 0; q < 3; q++) v[q] -= jepit(f * g[q], -S / 2, S / 2);
        }
        gradien();
        const p = Math.hypot(g[0], g[1], g[2]) || 1;
        const [x, y, z] = v;
        const [mx, my, mz] = [g[0] / p, g[1] / p, g[2] / p];
        titik[di(i, j, k)] = pos.length / 3;
        pos.push(x, y, z);
        normal.push(mx, my, mz);

        // Ikut lengan kalau lebih dekat ke lengan daripada ke badan, dan makin penuh ke arah tangan
        const ax = Math.abs(x);
        const jauh = (ax - BAHU[0]) * SL - (y - BAHU[1]) * CL;
        const lengan = mulus(-0.06, 0.08, dTorso(x, y, z) - dLengan(ax, y, z)) * mulus(-0.12, 0.22, jauh);
        const kaki = 1 - mulus(0.12, 0.66, y);
        const kanan = mulus(-0.08, 0.08, x);
        bobot.push(lengan * (1 - kanan), lengan * kanan, kaki * (1 - kanan), kaki * kanan);

        let gelap = 0;
        for (const h of [0.08, 0.2, 0.36]) gelap += Math.max(0, h - dDenganKepala(x + mx * h, y + my * h, z + mz * h)) / h;
        teduh.push(jepit(gelap / 2.1));
      }

  // Satu segi empat untuk tiap rusuk yang memotong permukaan
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const dalam = nilai[di(i, j, k)] < 0;
        const segi = (a: number, b: number, c: number, d: number, balik: boolean) => {
          const [p, q, r, s] = [titik[a], titik[b], titik[c], titik[d]];
          if (balik) idx.push(p, r, q, p, s, r);
          else idx.push(p, q, r, p, r, s);
        };
        if (dalam !== nilai[di(i + 1, j, k)] < 0) segi(di(i, j - 1, k - 1), di(i, j, k - 1), di(i, j, k), di(i, j - 1, k), !dalam);
        if (dalam !== nilai[di(i, j + 1, k)] < 0) segi(di(i - 1, j, k - 1), di(i - 1, j, k), di(i, j, k), di(i, j, k - 1), !dalam);
        if (dalam !== nilai[di(i, j, k + 1)] < 0) segi(di(i - 1, j - 1, k), di(i, j - 1, k), di(i, j, k), di(i - 1, j, k), !dalam);
      }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute('bobot', new THREE.Float32BufferAttribute(bobot, 4));
  geo.setAttribute('teduh', new THREE.Float32BufferAttribute(teduh, 1));
  geo.setIndex(idx);
  return geo;
};
