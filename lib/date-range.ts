// ช่วงเวลาสำหรับ Dashboard ตัดวันตามเวลาไทย (Asia/Bangkok = UTC+7 ตลอดปี ไม่มี DST)

export const TIME_ZONE = "Asia/Bangkok";
const OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_CUSTOM_DAYS = 366;

export type RangeKey = "today" | "7d" | "30d" | "month" | "custom";

export const RANGE_OPTIONS: { key: Exclude<RangeKey, "custom">; label: string }[] = [
  { key: "today", label: "วันนี้" },
  { key: "7d", label: "7 วัน" },
  { key: "30d", label: "30 วัน" },
  { key: "month", label: "เดือนนี้" },
];

/** วันที่แบบไทย (ไม่มีเวลา) เก็บเป็น "YYYY-MM-DD" */
export type LocalDate = string;

export type DateRange = {
  key: RangeKey;
  from: LocalDate; // รวมวันนี้
  to: LocalDate; // รวมวันนี้
  days: number;
  start: Date; // เวลาเริ่ม (UTC instant) = 00:00 ไทยของ from
  end: Date; // เวลาสิ้นสุด (ไม่รวม) = 00:00 ไทยของวันถัดจาก to
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function toLocalDate(dayIndex: number): LocalDate {
  return new Date(dayIndex * DAY_MS).toISOString().slice(0, 10);
}

/** จำนวนวันนับจาก epoch ของวันที่ไทย */
function dayIndexOf(date: LocalDate): number {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

export function isValidLocalDate(s: unknown): s is LocalDate {
  if (typeof s !== "string" || !DATE_RE.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s;
}

/** วันที่ไทยของ ณ ตอนนี้ */
export function todayInBangkok(now = Date.now()): LocalDate {
  return new Date(now + OFFSET_MS).toISOString().slice(0, 10);
}

/** 00:00 เวลาไทยของวันที่ → UTC instant */
export function bangkokMidnight(date: LocalDate): Date {
  return new Date(Date.parse(`${date}T00:00:00Z`) - OFFSET_MS);
}

function build(key: RangeKey, fromIdx: number, toIdx: number): DateRange {
  const from = toLocalDate(fromIdx);
  const to = toLocalDate(toIdx);
  return {
    key,
    from,
    to,
    days: toIdx - fromIdx + 1,
    start: bangkokMidnight(from),
    end: bangkokMidnight(toLocalDate(toIdx + 1)),
  };
}

/** แปลง searchParams เป็นช่วงเวลา ค่าผิดรูปแบบ → "วันนี้" */
export function resolveRange(
  params: { range?: string; from?: string; to?: string },
  now = Date.now(),
): DateRange {
  const today = dayIndexOf(todayInBangkok(now));
  switch (params.range) {
    case "7d":
      return build("7d", today - 6, today);
    case "30d":
      return build("30d", today - 29, today);
    case "month": {
      const firstOfMonth = dayIndexOf(`${toLocalDate(today).slice(0, 7)}-01`);
      return build("month", firstOfMonth, today);
    }
    case "custom": {
      if (isValidLocalDate(params.from) && isValidLocalDate(params.to)) {
        let a = dayIndexOf(params.from);
        let b = dayIndexOf(params.to);
        if (a > b) [a, b] = [b, a];
        if (b - a + 1 > MAX_CUSTOM_DAYS) a = b - MAX_CUSTOM_DAYS + 1;
        return build("custom", a, b);
      }
      return build("today", today, today);
    }
    default:
      return build("today", today, today);
  }
}

/** ช่วงก่อนหน้าที่ยาวเท่ากัน ต่อท้ายติดกันพอดี */
export function previousRange(range: DateRange): DateRange {
  const fromIdx = dayIndexOf(range.from);
  return build(range.key, fromIdx - range.days, fromIdx - 1);
}

/** รายการวันที่ทั้งหมดในช่วง (ใช้เติมวันที่ไม่มียอดขาย) */
export function eachDay(range: DateRange): LocalDate[] {
  const a = dayIndexOf(range.from);
  return Array.from({ length: range.days }, (_, i) => toLocalDate(a + i));
}

const dayLabel = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const fullDayLabel = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "31 ธ.ค." */
export function formatShortDate(date: LocalDate): string {
  return dayLabel.format(new Date(`${date}T00:00:00Z`));
}

/** "31 ธ.ค. 2569" */
export function formatLongDate(date: LocalDate): string {
  return fullDayLabel.format(new Date(`${date}T00:00:00Z`));
}

const dateTimeFormat = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

/** เวลาบิลตามเวลาไทย เช่น "31 ธ.ค. 14:05" */
export function formatBangkokDateTime(d: Date): string {
  return dateTimeFormat.format(d);
}

export function describeRange(range: DateRange): string {
  return range.days === 1
    ? formatLongDate(range.from)
    : `${formatShortDate(range.from)} – ${formatLongDate(range.to)}`;
}
