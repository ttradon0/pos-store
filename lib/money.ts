// เงินทั้งระบบเป็น "สตางค์" (integer) — 1 บาท = 100 สตางค์

const BAHT_PATTERN = /^\d{1,7}(\.\d{1,2})?$/;

/**
 * แปลงข้อความบาท เช่น "12", "12.5", "1,234.75" เป็นสตางค์ โดยไม่ผ่าน float
 * คืน null ถ้ารูปแบบไม่ถูกต้อง
 */
export function parseBahtToSatang(input: string): number | null {
  const s = input.trim().replace(/,/g, "");
  if (!BAHT_PATTERN.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

/** แปลงสตางค์เป็นข้อความบาทสำหรับช่องกรอก เช่น 1250 → "12.50" */
export function satangToBahtInput(satang: number): string {
  const sign = satang < 0 ? "-" : "";
  const abs = Math.abs(satang);
  return `${sign}${Math.trunc(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

const bahtFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** แสดงเงินแบบ ฿1,234.00 */
export function formatBaht(satang: number): string {
  const sign = satang < 0 ? "-" : "";
  // หาร 100 ตอนแสดงผลเท่านั้น ค่าที่ <= 2^53 แสดงทศนิยม 2 ตำแหน่งได้ถูกต้อง
  return `${sign}฿${bahtFormatter.format(Math.abs(satang) / 100)}`;
}
