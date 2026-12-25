import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

export type KunciGame = 'asap' | 'disaster' | 'gelembung' | 'kuis' | 'piring' | 'sehat' | 'tangkap' | 'budget' | 'kartu' | 'bakteri' | 'runner';

// Warna tiap dunia game: panel = latar panel, gelap = kotak di atas panel, terang = aksen
export const TEMA: Record<KunciGame, { panel: string; gelap: string; terang: string }> = {
  asap: { panel: '#4A3F78', gelap: '#352C5C', terang: '#FFB27A' },
  disaster: { panel: '#3F8A4B', gelap: '#2C6A38', terang: '#C9F08A' },
  gelembung: { panel: '#1C7FB8', gelap: '#135E8C', terang: '#8BE6F5' },
  kuis: { panel: '#7A3B9E', gelap: '#582776', terang: '#FFD35C' },
  piring: { panel: '#E0703A', gelap: '#B4511F', terang: '#FFE3A3' },
  sehat: { panel: '#1F9C87', gelap: '#147364', terang: '#B9F3D0' },
  tangkap: { panel: '#2E93D1', gelap: '#1E6C9F', terang: '#C5EEFF' },
  budget: { panel: '#C9443F', gelap: '#9A2E2B', terang: '#FFE08A' },
  kartu: { panel: '#5B49B8', gelap: '#41328F', terang: '#D9CEFF' },
  bakteri: { panel: '#1D5C74', gelap: '#133F52', terang: '#8FF0DA' },
  runner: { panel: '#2B9A8E', gelap: '#1C7169', terang: '#FFE27A' },
};

const INK = '#151515';
const tepi = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

// ---------- Bentuk yang dipakai bersama ----------
type Letak = { x: number; y: number; s?: number; r?: number };
const Taruh = ({ x, y, s = 1, r = 0, children }: Letak & { children: React.ReactNode }) => (
  <G transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{children}</G>
);

const Apel = (p: Letak) => (
  <Taruh {...p}>
    <Path d="M0 -14 C-10 -24 -30 -18 -28 4 C-27 22 -12 32 0 26 C12 32 27 22 28 4 C30 -18 10 -24 0 -14 Z" fill="#F2444A" {...tepi} />
    <Path d="M0 -14 Q0 -26 6 -32" fill="none" {...tepi} />
    <Path d="M4 -24 Q16 -36 26 -26 Q16 -16 4 -24 Z" fill="#8BC53F" {...tepi} strokeWidth={3} />
    <Path d="M-19 -4 Q-20 -12 -12 -14" fill="none" stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={5} strokeLinecap="round" />
  </Taruh>
);

const Wortel = (p: Letak) => (
  <Taruh {...p}>
    <Path d="M-6 -20 Q-16 -36 -8 -42 Q0 -38 0 -24 Q4 -42 14 -40 Q16 -30 6 -20 Z" fill="#6BBF3A" {...tepi} strokeWidth={3} />
    <Path d="M-14 -18 Q0 -28 14 -18 Q14 10 0 36 Q-14 10 -14 -18 Z" fill="#FF9234" {...tepi} />
    <Path d="M-11 -6 L-2 -4 M11 4 L3 6 M-7 14 L0 15" fill="none" stroke="#C9601A" strokeWidth={3} strokeLinecap="round" />
  </Taruh>
);

const Kuman = ({ warna, ...p }: Letak & { warna: string }) => (
  <Taruh {...p}>
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
      <G key={a} transform={`rotate(${a})`}>
        <Line x1={0} y1={-22} x2={0} y2={-33} {...tepi} strokeWidth={8} />
        <Line x1={0} y1={-22} x2={0} y2={-32} stroke={warna} strokeWidth={3} />
      </G>
    ))}
    <Circle r={25} fill={warna} {...tepi} />
    <Circle cx={-9} cy={-4} r={6.5} fill="#FFFFFF" />
    <Circle cx={9} cy={-4} r={6.5} fill="#FFFFFF" />
    <Circle cx={-8} cy={-3} r={3} fill={INK} />
    <Circle cx={8} cy={-3} r={3} fill={INK} />
    <Path d="M-15 -14 L-5 -10 M15 -14 L5 -10" {...tepi} strokeWidth={3} />
    <Path d="M-8 11 Q0 5 8 11" fill="none" {...tepi} strokeWidth={3} />
  </Taruh>
);

const AwanBentuk = ({ warna = '#FFFFFF', ...p }: Letak & { warna?: string }) => (
  <Taruh {...p}>
    <Path d="M-34 14 Q-46 12 -42 -2 Q-38 -12 -26 -9 Q-20 -26 -2 -23 Q12 -22 16 -10 Q34 -14 38 0 Q40 14 28 14 Z" fill={warna} />
  </Taruh>
);

export const AsapMarah = ({ warna, ramah, ...p }: Letak & { warna: string; ramah?: boolean }) => (
  <Taruh {...p}>
    <Path d="M-34 16 Q-48 12 -42 -4 Q-38 -14 -26 -10 Q-20 -30 0 -27 Q16 -26 19 -12 Q38 -14 40 2 Q40 16 28 17 Z" fill={warna} {...tepi} />
    <Circle cx={-10} cy={-3} r={6} fill="#FFFFFF" />
    <Circle cx={12} cy={-3} r={6} fill="#FFFFFF" />
    <Circle cx={-9} cy={-2} r={2.8} fill={INK} />
    <Circle cx={11} cy={-2} r={2.8} fill={INK} />
    {ramah ? null : <Path d="M-17 -13 L-6 -9 M19 -13 L8 -9" {...tepi} strokeWidth={3} />}
    <Path d={ramah ? 'M-6 5 Q1 13 8 5' : 'M-6 9 Q1 4 8 9'} fill="none" {...tepi} strokeWidth={3} />
  </Taruh>
);

const Bintang = ({ warna = '#FFE600', garis = true, ...p }: Letak & { warna?: string; garis?: boolean }) => (
  <Taruh {...p}>
    <Path d="M0 -16 L4.7 -5.5 L16 -4.6 L7.4 3 L10 14 L0 8.2 L-10 14 L-7.4 3 L-16 -4.6 L-4.7 -5.5 Z" fill={warna} {...(garis ? tepi : {})} strokeWidth={garis ? 3 : 0} />
  </Taruh>
);

const Pohon = (p: Letak) => (
  <Taruh {...p}>
    <Rect x={-6} y={-6} width={12} height={34} fill="#8A5A34" />
    <Circle cy={-26} r={30} fill="#3F9A4A" />
    <Circle cx={-19} cy={-12} r={20} fill="#3F9A4A" />
    <Circle cx={19} cy={-12} r={20} fill="#3F9A4A" />
    <Circle cx={-9} cy={-34} r={13} fill="#5AB65C" />
    <Circle cx={14} cy={-14} r={5} fill="#F2444A" />
    <Circle cx={-16} cy={-10} r={5} fill="#F2444A" />
    <Circle cx={3} cy={-34} r={5} fill="#F2444A" />
  </Taruh>
);

const Langit = ({ id, dari, ke }: { id: string; dari: string; ke: string }) => (
  <>
    <Defs>
      <LinearGradient id={`langit-${id}`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={dari} />
        <Stop offset="1" stopColor={ke} />
      </LinearGradient>
    </Defs>
    <Rect width={300} height={420} fill={`url(#langit-${id})`} />
  </>
);

// ---------- Dunia tiap game (ruang gambar 300 x 420, bagian bawah selalu terlihat) ----------
const DUNIA: Record<KunciGame, () => React.ReactNode> = {
  asap: () => (
    <>
      <Langit id="asap" dari="#2B2456" ke="#F79A6B" />
      <Circle cx={212} cy={262} r={44} fill="#FFD9A0" opacity={0.35} />
      <Circle cx={212} cy={262} r={30} fill="#FFE8B8" />
      {[[30, 50], [80, 110], [140, 40], [250, 70], [200, 130], [40, 170], [270, 160], [110, 190]].map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={i % 2 ? 1.6 : 2.4} fill="#FFFFFF" opacity={0.7} />
      ))}
      {[[0, 100, 46], [42, 140, 34], [72, 86, 50], [118, 124, 40], [154, 74, 46], [196, 112, 36], [228, 92, 34], [258, 136, 46]].map(([x, h, w], i) => (
        <Rect key={i} x={x} y={390 - h} width={w} height={h + 40} fill="#6A4B86" opacity={0.75} />
      ))}
      {[[-8, 62, 56], [54, 96, 44], [104, 54, 52], [162, 82, 44], [212, 50, 46], [256, 88, 54]].map(([x, h, w], i) => (
        <G key={i}>
          <Rect x={x} y={400 - h} width={w} height={h + 40} fill="#33295A" />
          {[0, 1, 2, 3].map((k) => (
            <Rect key={k} x={x + 9 + (k % 2) * (w / 2 - 4)} y={410 - h + Math.floor(k / 2) * 18} width={9} height={9} rx={1.5} fill={(i + k) % 3 ? '#FFD35C' : '#4D4080'} />
          ))}
        </G>
      ))}
      <Rect y={398} width={300} height={22} fill="#241C45" />
    </>
  ),
  disaster: () => (
    <>
      <Langit id="disaster" dari="#8FDCEB" ke="#E6F9D8" />
      <AwanBentuk x={70} y={120} s={1.1} />
      <AwanBentuk x={225} y={190} s={0.8} />
      <Path d="M0 280 Q70 230 150 268 T300 250 V420 H0 Z" fill="#9BD66E" />
      <Path d="M0 306 H300 V420 H0 Z" fill="#6DBB4C" />
      {Array.from({ length: 11 }).map((_, i) => (
        <Path key={i} d={`M${i * 30 - 8} 312 V276 L${i * 30 + 1} 266 L${i * 30 + 10} 276 V312 Z`} fill="#FFF4DA" stroke="#D9BE8E" strokeWidth={2} />
      ))}
      <Rect y={288} width={300} height={7} fill="#FFF4DA" stroke="#D9BE8E" strokeWidth={2} />
      {[330, 362, 394].map((y, i) => (
        <G key={y}>
          <Rect x={-10} y={y} width={320} height={22} rx={11} fill="#8A5A34" />
          <Rect x={-10} y={y} width={320} height={7} rx={3.5} fill="#A6744A" />
          {[0, 1, 2, 3, 4].map((k) => (
            <Path key={k} d={`M${30 + k * 62 + i * 14} ${y + 5} q-9 -5 -9 -15 q9 2 9 15 q0 -13 9 -15 q0 10 -9 15 Z`} fill="#BDE86B" />
          ))}
        </G>
      ))}
    </>
  ),
  gelembung: () => (
    <>
      <Langit id="gelembung" dari="#6FDDF0" ke="#175A9E" />
      {[[40, 70], [130, 60], [215, 80]].map(([x, w], i) => (
        <Polygon key={i} points={`${x},0 ${x + w * 0.5},0 ${x + w * 0.1},420 ${x - w * 1.5},420`} fill="#FFFFFF" opacity={0.09} />
      ))}
      <Path d="M0 352 Q60 318 120 350 T300 330 V420 H0 Z" fill="#124A86" />
      <Path d="M0 384 Q80 360 160 382 T300 372 V420 H0 Z" fill="#F3D9A0" />
      <Path d="M0 398 Q80 384 160 398 T300 390 V420 H0 Z" fill="#E3BF7C" />
      {[[26, 78], [44, 54], [262, 88], [280, 58]].map(([x, h], i) => (
        <Path key={i} d={`M${x} 394 q-12 -${h * 0.25} 0 -${h * 0.5} t0 -${h * 0.5}`} fill="none" stroke={i % 2 ? '#7ED36B' : '#3FAE6A'} strokeWidth={9} strokeLinecap="round" />
      ))}
      <Path d="M214 392 v-24 m0 10 q-16 0 -16 -20 m16 12 q16 0 16 -22" fill="none" stroke="#FF7F92" strokeWidth={9} strokeLinecap="round" />
      <Path d="M88 396 v-16 m0 6 q-11 0 -11 -14 m11 8 q11 0 11 -15" fill="none" stroke="#FFB45C" strokeWidth={7} strokeLinecap="round" />
      {[[70, 300, 5], [82, 276, 3], [240, 290, 6], [228, 262, 3.5], [150, 220, 4], [60, 150, 5], [250, 120, 4], [180, 90, 3]].map(([x, y, r], i) => (
        <Circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={2} />
      ))}
    </>
  ),
  kuis: () => (
    <>
      <Rect width={300} height={420} fill="#5A2580" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * Math.PI) / 6;
        const b = a + Math.PI / 12;
        return <Polygon key={i} points={`150,300 ${150 + Math.cos(a) * 420},${300 + Math.sin(a) * 420} ${150 + Math.cos(b) * 420},${300 + Math.sin(b) * 420}`} fill="#8E47B8" opacity={0.6} />;
      })}
      <Circle cx={150} cy={300} r={74} fill="#FFD35C" opacity={0.28} />
      <Path d="M0 0 H52 Q34 210 0 330 Z" fill="#D93A5E" />
      <Path d="M0 0 H26 Q18 210 0 300 Z" fill="#F0587A" />
      <Path d="M300 0 H248 Q266 210 300 330 Z" fill="#D93A5E" />
      <Path d="M300 0 H274 Q282 210 300 300 Z" fill="#F0587A" />
      <Path d="M-10 420 Q150 340 310 420 Z" fill="#FFB43B" />
      <Path d="M-10 432 Q150 358 310 432 Z" fill="#E88A1E" />
      {Array.from({ length: 9 }).map((_, i) => {
        const u = i / 8;
        return <Circle key={i} cx={14 + u * 272} cy={416 - Math.sin(u * Math.PI) * 32} r={4.5} fill={i % 2 ? '#FFFFFF' : '#FFF3A8'} />;
      })}
    </>
  ),
  piring: () => (
    <>
      <Rect width={300} height={420} fill="#FFE9BF" />
      {Array.from({ length: 8 }).map((_, i) => (
        <G key={i}>
          <Line x1={i * 44} y1={0} x2={i * 44} y2={320} stroke="#F6D49A" strokeWidth={3} />
          <Line x1={0} y1={i * 44 + 8} x2={300} y2={i * 44 + 8} stroke="#F6D49A" strokeWidth={3} />
        </G>
      ))}
      <Rect x={-4} y={262} width={92} height={9} rx={4} fill="#A8683A" />
      <Rect x={14} y={234} width={20} height={28} rx={5} fill="#5BB8E8" />
      <Rect x={42} y={240} width={18} height={22} rx={5} fill="#F2444A" />
      <Rect x={212} y={262} width={92} height={9} rx={4} fill="#A8683A" />
      <Path d="M232 262 V244 H256 V262 Z M244 244 q-14 -10 -10 -24 q12 4 10 24 q2 -18 14 -20 q2 14 -14 20" fill="#4FA85A" />
      <Rect x={270} y={236} width={16} height={26} rx={5} fill="#FFB43B" />
      <Rect y={318} width={300} height={110} fill="#F2695C" />
      {Array.from({ length: 4 }).map((_, r) =>
        Array.from({ length: 11 }).map((__, c) => ((r + c) % 2 ? <Rect key={`${r}-${c}`} x={c * 28 - 4} y={318 + r * 28} width={28} height={28} fill="#FFFFFF" opacity={0.85} /> : null)),
      )}
      <Rect y={314} width={300} height={8} fill="#C94A40" />
    </>
  ),
  sehat: () => (
    <>
      <Rect width={300} height={420} fill="#6FD6A8" />
      <Polygon points="190,0 300,0 300,420 110,420" fill="#FF8B7E" />
      <Polygon points="183,0 197,0 117,420 103,420" fill="#FFFFFF" />
      {[[40, 60], [96, 128], [30, 200], [84, 270], [28, 340]].map(([x, y], i) => (
        <Path key={i} d={`M${x} ${y} l7 8 l14 -17`} fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {[[240, 60], [212, 140], [270, 200], [206, 270], [264, 340]].map(([x, y], i) => (
        <Path key={i} d={`M${x} ${y} l15 15 m0 -15 l-15 15`} fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={6} strokeLinecap="round" />
      ))}
    </>
  ),
  tangkap: () => (
    <>
      <Langit id="tangkap" dari="#58BDF0" ke="#DDF6FF" />
      <Circle cx={244} cy={70} r={30} fill="#FFE27A" />
      <Circle cx={244} cy={70} r={42} fill="#FFE27A" opacity={0.3} />
      <AwanBentuk x={76} y={70} s={1.2} />
      <AwanBentuk x={196} y={160} s={0.9} />
      <AwanBentuk x={50} y={222} s={0.8} />
      <Path d="M0 318 Q80 262 160 312 T300 292 V420 H0 Z" fill="#A9DE79" />
      <Pohon x={38} y={334} s={0.95} />
      <Pohon x={262} y={330} s={1.05} />
      <Pohon x={214} y={338} s={0.6} />
      <Path d="M0 362 Q90 336 180 360 T300 350 V420 H0 Z" fill="#6DBB4C" />
      {[[30, 392], [92, 380], [160, 398], [226, 384], [278, 400]].map(([x, y], i) => (
        <Path key={i} d={`M${x} ${y} l-5 -11 m5 11 l0 -14 m0 14 l5 -11`} stroke="#3F8F38" strokeWidth={3} strokeLinecap="round" />
      ))}
    </>
  ),
  budget: () => (
    <>
      <Rect width={300} height={420} fill="#FFE3B5" />
      <Path d="M0 0 H300 V234 H0 Z" fill="#9ADCF0" />
      <AwanBentuk x={60} y={90} />
      <AwanBentuk x={236} y={130} s={0.8} />
      <Rect x={14} y={240} width={9} height={140} fill="#8A5A34" />
      <Rect x={277} y={240} width={9} height={140} fill="#8A5A34" />
      <Rect y={262} width={300} height={90} fill="#C98A55" />
      {Array.from({ length: 10 }).map((_, i) => (
        <Path key={i} d={`M${i * 30} 206 H${i * 30 + 30} V252 a15 13 0 0 1 -30 0 Z`} fill={i % 2 ? '#FFFFFF' : '#F2444A'} />
      ))}
      <Rect y={200} width={300} height={8} fill="#B32D32" />
      <Rect y={346} width={300} height={80} fill="#A8683A" />
      <Rect y={342} width={300} height={10} fill="#7E4A26" />
      {[[52, '#8BC53F'], [150, '#FF9234'], [248, '#F2444A']].map(([x, c], k) => (
        <G key={k}>
          {[-24, -8, 8, 24].map((d) => (
            <Circle key={d} cx={Number(x) + d} cy={364} r={11} fill={String(c)} />
          ))}
          <Rect x={Number(x) - 40} y={368} width={80} height={36} rx={5} fill="#E3B27A" />
          <Rect x={Number(x) - 40} y={383} width={80} height={4} fill="#B98450" />
        </G>
      ))}
    </>
  ),
  kartu: () => (
    <>
      <Rect width={300} height={420} fill="#4B3AA3" />
      {Array.from({ length: 9 }).map((_, r) =>
        Array.from({ length: 6 }).map((__, c) => (
          <Path key={`${r}-${c}`} d={`M${c * 60 + (r % 2) * 30} ${r * 52 - 18} l18 24 l-18 24 l-18 -24 Z`} fill="#6350C4" />
        )),
      )}
      <Circle cx={150} cy={316} r={92} fill="#8B78F0" opacity={0.45} />
      <Ellipse cx={150} cy={402} rx={170} ry={36} fill="#32257A" />
    </>
  ),
  bakteri: () => (
    <>
      <Langit id="bakteri" dari="#0E2F45" ke="#1E7C82" />
      <Circle cx={150} cy={210} r={176} fill="none" stroke="#8FF0DA" strokeOpacity={0.16} strokeWidth={10} />
      <Circle cx={150} cy={210} r={138} fill="#8FF0DA" opacity={0.06} />
      {[[50, 90, 26], [238, 60, 18], [262, 200, 30], [36, 250, 20], [210, 300, 16], [96, 180, 12]].map(([x, y, r], i) => (
        <G key={i} opacity={0.22}>
          <Circle cx={x} cy={y} r={r} fill="#8FF0DA" />
          <Circle cx={x + r * 0.2} cy={y - r * 0.1} r={r * 0.4} fill="#0E2F45" />
        </G>
      ))}
      {[[120, 60, 30], [200, 130, -40], [70, 320, 60], [250, 260, 15]].map(([x, y, r], i) => (
        <G key={i} transform={`translate(${x} ${y}) rotate(${r})`} opacity={0.2}>
          <Rect x={-16} y={-6} width={32} height={12} rx={6} fill="#FFD35C" />
        </G>
      ))}
      <Path d="M0 398 Q150 372 300 398 V420 H0 Z" fill="#0B2535" />
    </>
  ),
  runner: () => (
    <>
      <Langit id="runner" dari="#5CC8EE" ke="#FFF3C9" />
      <Circle cx={214} cy={236} r={36} fill="#FFD35C" />
      <Circle cx={214} cy={236} r={50} fill="#FFD35C" opacity={0.3} />
      <AwanBentuk x={70} y={120} s={1.1} />
      <AwanBentuk x={84} y={236} s={0.75} />
      <Path d="M0 290 L54 240 L100 282 L150 236 L206 286 L252 250 L300 288 V420 H0 Z" fill="#7CC9A4" />
      <Path d="M0 304 Q80 276 160 300 T300 294 V420 H0 Z" fill="#6DBB4C" />
      <Polygon points="132,298 168,298 268,420 32,420" fill="#4D5468" />
      <Polygon points="128,298 132,298 32,420 14,420" fill="#FFFFFF" />
      <Polygon points="168,298 172,298 286,420 268,420" fill="#FFFFFF" />
      {[[304, 8, 2], [320, 13, 3.4], [346, 20, 5], [384, 30, 7]].map(([y, h, w], i) => (
        <Rect key={i} x={150 - w / 2} y={y} width={w} height={h} fill="#FFE600" />
      ))}
      <Pohon x={34} y={330} s={0.6} />
      <Pohon x={272} y={326} s={0.5} />
    </>
  ),
};

// ---------- Tokoh di depan dunia, untuk poster ----------
const TOKOH: Record<KunciGame, () => React.ReactNode> = {
  asap: () => (
    <>
      <AsapMarah x={94} y={318} s={1.35} warna="#9AA3B5" />
      <AsapMarah x={218} y={352} s={1} warna="#C7CDD9" />
    </>
  ),
  disaster: () => (
    <>
      <Kuman x={216} y={334} s={1.15} warna="#B06CF0" />
      <Taruh x={92} y={336}>
        <Path d="M0 -44 L34 -32 V-4 Q32 26 0 40 Q-32 26 -34 -4 V-32 Z" fill="#5BB8E8" {...tepi} />
        <Path d="M0 -44 V40 Q-32 26 -34 -4 V-32 Z" fill="#8AD3F5" />
        <Path d="M0 -44 L34 -32 V-4 Q32 26 0 40 Q-32 26 -34 -4 V-32 Z" fill="none" {...tepi} />
        <Bintang x={0} y={-4} s={0.95} />
      </Taruh>
    </>
  ),
  gelembung: () => (
    <>
      {[[100, 318, 46], [204, 350, 38]].map(([x, y, r], i) => (
        <G key={i}>
          <Circle cx={x} cy={y} r={r} fill="#FFFFFF" fillOpacity={0.28} {...tepi} stroke="#FFFFFF" />
          {i === 0 ? <Apel x={x} y={y + 1} s={0.8} /> : <Wortel x={x} y={y + 2} s={0.62} r={18} />}
          <Path d={`M${x - r * 0.68} ${y - r * 0.2} Q${x - r * 0.6} ${y - r * 0.62} ${x - r * 0.2} ${y - r * 0.7}`} fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />
        </G>
      ))}
    </>
  ),
  kuis: () => (
    <>
      <Taruh x={150} y={322} r={-5}>
        <Rect x={-50} y={-46} width={100} height={88} rx={20} fill="#FFFFFF" {...tepi} />
        <Path d="M-18 -16 Q-16 -34 2 -33 Q20 -32 19 -15 Q18 -4 3 1 V9" fill="none" stroke={INK} strokeWidth={19} strokeLinecap="round" />
        <Path d="M-18 -16 Q-16 -34 2 -33 Q20 -32 19 -15 Q18 -4 3 1 V9" fill="none" stroke="#F2444A" strokeWidth={12} strokeLinecap="round" />
        <Circle cx={3} cy={27} r={7.5} fill="#F2444A" {...tepi} />
      </Taruh>
      <Bintang x={70} y={302} s={1.05} r={-14} />
      <Bintang x={232} y={334} s={1.2} r={12} />
    </>
  ),
  piring: () => (
    <>
      <Ellipse cx={150} cy={352} rx={92} ry={40} fill="#FFFFFF" {...tepi} />
      <Ellipse cx={150} cy={348} rx={66} ry={26} fill="#EAF3F6" />
      <Apel x={112} y={324} s={0.85} />
      <Wortel x={186} y={326} s={0.8} r={24} />
      <Taruh x={150} y={330}>
        <Path d="M-5 0 V20 H5 V0" fill="#B5E07A" {...tepi} />
        <Path d="M-22 2 Q-30 -12 -16 -18 Q-12 -32 2 -28 Q18 -32 18 -16 Q28 -8 20 3 Q0 10 -22 2 Z" fill="#4FA85A" {...tepi} />
      </Taruh>
    </>
  ),
  sehat: () => (
    <>
      <Apel x={78} y={324} s={1.5} r={-8} />
      <Taruh x={222} y={330} r={8}>
        <Path d="M4 -40 L14 -66 L26 -66" fill="none" {...tepi} strokeWidth={9} />
        <Path d="M4 -40 L14 -66 L26 -66" fill="none" stroke="#FFFFFF" strokeWidth={4} />
        <Path d="M-28 -36 H28 L20 42 H-20 Z" fill="#F2444A" {...tepi} />
        <Path d="M-25 -12 H25 L22 16 H-22 Z" fill="#FFFFFF" />
        <Rect x={-32} y={-44} width={64} height={11} rx={5} fill="#FFFFFF" {...tepi} />
      </Taruh>
    </>
  ),
  tangkap: () => (
    <>
      <Apel x={104} y={268} s={0.85} r={-16} />
      <Wortel x={200} y={286} s={0.8} r={24} />
      <Taruh x={150} y={358}>
        <Path d="M-46 -18 Q0 -92 46 -18" fill="none" {...tepi} strokeWidth={12} />
        <Path d="M-46 -18 Q0 -92 46 -18" fill="none" stroke="#C98A55" strokeWidth={5.5} />
        <Path d="M-58 -20 H58 L44 34 H-44 Z" fill="#E3A862" {...tepi} />
        <Path d="M-53 -2 H53 M-48 16 H48 M-26 -18 L-20 33 M0 -18 V33 M26 -18 L20 33" stroke="#B37B3C" strokeWidth={3} />
        <Rect x={-63} y={-27} width={126} height={14} rx={7} fill="#F2C286" {...tepi} />
      </Taruh>
    </>
  ),
  budget: () => (
    <>
      <Taruh x={98} y={326}>
        <Circle r={40} fill="#F4C91C" {...tepi} />
        <Circle r={28} fill="#FFE27A" />
        <Path d="M-8 14 V-14 H2 Q12 -14 12 -5 Q12 4 2 4 H-8 M2 4 L12 14" fill="none" {...tepi} strokeWidth={5} />
      </Taruh>
      <Taruh x={210} y={330} r={10}>
        <Path d="M-36 -34 H20 L42 0 L20 34 H-36 Z" fill="#FFFFFF" {...tepi} />
        <Circle cx={22} cy={0} r={6} fill="#9ADCF0" {...tepi} />
        <Path d="M-24 -10 H4 M-24 8 H-4" {...tepi} stroke="#F2444A" strokeWidth={6} />
      </Taruh>
    </>
  ),
  kartu: () => (
    <>
      <Taruh x={106} y={326} r={-13}>
        <Rect x={-38} y={-52} width={76} height={104} rx={13} fill="#F2444A" {...tepi} />
        <Rect x={-28} y={-42} width={56} height={84} rx={8} fill="none" stroke="#FFFFFF" strokeWidth={3} />
        <Bintang x={0} y={0} s={1.2} />
      </Taruh>
      <Taruh x={194} y={332} r={11}>
        <Rect x={-38} y={-52} width={76} height={104} rx={13} fill="#FFFFFF" {...tepi} />
        <Apel x={0} y={0} s={0.95} />
      </Taruh>
    </>
  ),
  bakteri: () => (
    <>
      <Kuman x={90} y={300} s={1.05} warna="#FF5D72" />
      <Kuman x={208} y={338} s={1.35} warna="#55D68A" />
      <Circle cx={208} cy={338} r={55} fill="none" stroke="#FFE600" strokeWidth={5} />
      <Path d="M208 272 V294 M208 382 V404 M142 338 H164 M252 338 H274" stroke="#FFE600" strokeWidth={6} strokeLinecap="round" />
    </>
  ),
  runner: () => (
    <>
      <Apel x={98} y={362} s={0.95} />
      <Taruh x={208} y={360}>
        <Path d="M-9 -44 H9 L28 24 H-28 Z" fill="#FF7A2F" {...tepi} />
        <Path d="M-15 -22 H15 L20 -4 H-20 Z" fill="#FFFFFF" />
        <Rect x={-38} y={22} width={76} height={13} rx={6} fill="#FF7A2F" {...tepi} />
      </Taruh>
      <Bintang x={150} y={320} s={0.8} />
    </>
  ),
};

// Gambar dunia sebuah game. tokoh = tampilkan benda utama (poster), tanpa itu hanya latar (arena)
export const LatarGame = React.memo(({ kunci, tokoh }: { kunci: KunciGame; tokoh?: boolean }) => (
  <Svg pointerEvents="none" width="100%" height="100%" viewBox="0 0 300 420" preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute', left: 0, top: 0 }}>
    {DUNIA[kunci]()}
    {tokoh ? TOKOH[kunci]() : null}
  </Svg>
));
LatarGame.displayName = 'LatarGame';
