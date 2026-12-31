"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { formatShortDate } from "@/lib/date-range";
import { formatBaht } from "@/lib/money";
import type { SeriesPoint } from "@/lib/queries/dashboard";

const BAR = "var(--chart-1)";
const INK_2 = "#5e5d59";
const GRID = "#e8e6dc";

const compactBaht = (satang: number) => {
  const baht = satang / 100;
  if (baht >= 1_000_000) return `฿${(baht / 1_000_000).toLocaleString("en-US", { maximumFractionDigits: 1 })}M`;
  if (baht >= 1000) return `฿${(baht / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })}k`;
  return `฿${baht.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
};

/** ขีดแกน Y เป็นเลขกลม (หน่วยสตางค์): 0, step, 2·step, … โดย step = 1/2/2.5/5 × 10^n บาท */
function niceTicks(maxSatang: number, count = 4): number[] {
  const maxBaht = Math.max(1, maxSatang / 100);
  const raw = maxBaht / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((st) => st >= raw) ?? 10 * pow;
  const n = Math.ceil(maxBaht / step);
  return Array.from({ length: n + 1 }, (_, i) => Math.round(i * step * 100));
}

function ChartTooltip({
  active,
  payload,
  unit,
}: TooltipContentProps<number, string> & { unit: "day" | "hour" }) {
  const p = payload?.[0]?.payload as (SeriesPoint & { name: string }) | undefined;
  if (!active || !p) return null;
  return (
    <div className="rounded-xl border bg-popover px-3 py-2 text-sm shadow-md">
      <p className="font-medium">{unit === "day" ? formatShortDate(p.key) : `${p.label} น.`}</p>
      <p className="tabular-nums">{formatBaht(p.revenueSatang)}</p>
      <p className="text-muted-foreground tabular-nums">{p.bills} บิล</p>
    </div>
  );
}

export function SalesChart({ unit, points }: { unit: "day" | "hour"; points: SeriesPoint[] }) {
  const total = points.reduce((s, p) => s + p.revenueSatang, 0);
  const ticks = niceTicks(Math.max(0, ...points.map((p) => p.revenueSatang)));
  const tickFormatter = (key: string) =>
    unit === "day" ? formatShortDate(key) : `${key.padStart(2, "0")}`;

  return (
    <div>
      <div
        role="img"
        aria-label={`กราฟแท่งยอดขาย${unit === "day" ? "รายวัน" : "รายชั่วโมง"} รวม ${formatBaht(total)} ดูตัวเลขได้ในตารางด้านล่าง`}
        className="h-64 w-full"
      >
        {total === 0 ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed text-muted-foreground">
            ยังไม่มียอดขายในช่วงนี้
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap="20%">
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis
                dataKey="key"
                tickFormatter={tickFormatter}
                tick={{ fill: INK_2, fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: GRID }}
                interval="preserveStartEnd"
                minTickGap={16}
              />
              <YAxis
                ticks={ticks}
                domain={[0, ticks[ticks.length - 1]]}
                tickFormatter={compactBaht}
                tick={{ fill: INK_2, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={56}
              />
              <Tooltip
                cursor={{ fill: "rgba(217,119,87,0.08)" }}
                content={(props) => <ChartTooltip {...(props as TooltipContentProps<number, string>)} unit={unit} />}
              />
              <Bar dataKey="revenueSatang" fill={BAR} radius={[4, 4, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
      {total > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted-foreground">ดูเป็นตาราง</summary>
          <div className="mt-2 max-h-60 overflow-y-auto">
            <table className="w-full text-left">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 font-medium">{unit === "day" ? "วันที่" : "ชั่วโมง"}</th>
                  <th className="py-1 text-right font-medium">บิล</th>
                  <th className="py-1 text-right font-medium">ยอดขาย</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {points
                  .filter((p) => p.bills > 0)
                  .map((p) => (
                    <tr key={p.key} className="border-t">
                      <td className="py-1">{unit === "day" ? formatShortDate(p.key) : `${p.label} น.`}</td>
                      <td className="py-1 text-right">{p.bills}</td>
                      <td className="py-1 text-right">{formatBaht(p.revenueSatang)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
