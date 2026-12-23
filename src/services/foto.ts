import * as ImageManipulator from 'expo-image-manipulator';

const batasBase64 = 1400000;

export const siapkanBase64Foto = async (
  uri: string,
  lebar: number,
  tinggi: number,
  sisiMaks = 900,
  kompresi = 0.6,
): Promise<string | null> => {
  const percobaan = [
    { sisi: sisiMaks, kompresi },
    { sisi: Math.round(sisiMaks * 0.7), kompresi: Math.max(0.35, kompresi - 0.15) },
    { sisi: Math.round(sisiMaks * 0.5), kompresi: Math.max(0.3, kompresi - 0.25) },
  ];
  const sisiAsli = Math.max(lebar, tinggi);
  for (const opsi of percobaan) {
    const skala = sisiAsli > opsi.sisi ? opsi.sisi / sisiAsli : 1;
    const targetW = Math.max(1, Math.round((lebar > 0 ? lebar : opsi.sisi) * skala));
    const targetH = Math.max(1, Math.round((tinggi > 0 ? tinggi : opsi.sisi) * skala));
    const hasil = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: targetW, height: targetH } }],
      { compress: opsi.kompresi, format: ImageManipulator.SaveFormat.JPEG, base64: true },
    );
    const b64 = hasil.base64 ?? null;
    if (b64 != null && b64.length <= batasBase64) return b64;
  }
  return null;
};
