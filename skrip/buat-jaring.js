// Membuat src/zimo3d/jaring.ts dari skrip/bentuk-badan.ts. Jalankan: npm run jaring
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const akar = path.join(__dirname, '..');
const hasil = path.join(akar, 'src/zimo3d/jaring.ts');
const tulis = (titik, segitiga, data) =>
  fs.writeFileSync(hasil, `// Dibuat otomatis oleh skrip/buat-jaring.js, jangan diubah manual\nexport const JARING = { titik: ${titik}, segitiga: ${segitiga}, data: '${data}' };\n`);
if (!fs.existsSync(hasil)) tulis(0, 0, '');

require.extensions['.ts'] = (modul, berkas) =>
  modul._compile(ts.transpileModule(fs.readFileSync(berkas, 'utf8'), { compilerOptions: { module: 'commonjs', target: 'es2020' } }).outputText, berkas);
const { buatJaring } = require('./bentuk-badan.ts');
const { SKALA_POSISI } = require('../src/zimo3d/badan.ts');

const geo = buatJaring();
const n = geo.attributes.position.count;
const { position, normal, bobot, teduh } = geo.attributes;
const pos = Int16Array.from(position.array, (v) => Math.round(v * SKALA_POSISI));
const nor = new Int8Array(n * 4);
const ted = new Uint8Array(n * 4);
for (let i = 0; i < n; i++) {
  nor.set([normal.getX(i), normal.getY(i), normal.getZ(i)].map((v) => Math.round(v * 127)), i * 4);
  ted[i * 4] = Math.round(teduh.getX(i) * 255);
}
const bob = Uint8Array.from(bobot.array, (v) => Math.round(v * 255));
const idx = Uint16Array.from(geo.index.array);
tulis(n, idx.length / 3, Buffer.concat([pos, nor, bob, ted, idx].map((a) => Buffer.from(a.buffer))).toString('base64'));
console.log(`jaring.ts: ${n} titik, ${idx.length / 3} segitiga, ${Math.round(fs.statSync(hasil).size / 1024)} KB`);
