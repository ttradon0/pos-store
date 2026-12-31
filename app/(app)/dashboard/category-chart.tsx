"use client";

import {
  Bar,
  BarChart,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { formatBaht } from "@/lib/money";
import type { CategorySales } from "@/lib/queries/dashboard";

const BAR = "var(--chart-1)";
const INK = "#141413";
const INK_2 = "#5e5d59";

function ChartTooltip({ active, payload }: TooltipContentProps<number, string>) {
  const p = payload?.[0]?.payload as CategorySales | undefined;
  if (!active || !p) return null;
  return (
    <div className="rounded-xl border bg-popover px-3 py-2 text-sm shadow-md">
      <p className="font-medium">{p.name}</p>
      <p className="tabular-nums">{formatBaht(p.revenueSatang)}</p>
    </div>
  );
}

export function CategoryChart({ data }: { data: CategorySales[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed text-muted-foreground">
        ยังไม่มียอดขายในช่วงนี้
      </div>
    );
  }
  const total = data.reduce((s, d) => s + d.revenueSatang, 0);
  // แท่งละ ~40px (แท่ง 24px + ช่องว่าง)
  const height = Math.max(160, data.length * 44 + 16);

  return (
    <div
      role="img"
      aria-label={`ยอดขายตามหมวด: ${data.map((d) => `${d.name} ${formatBaht(d.revenueSatang)}`).join(", ")}`}
      style={{ height }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 88, bottom: 0, left: 0 }}>
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis
            type="category"
            dataKey="name"
            width={92}
            tick={{ fill: INK, fontSize: 13 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip cursor={{ fill: "rgba(217,119,87,0.08)" }} content={(props) => <ChartTooltip {...(props as TooltipContentProps<number, string>)} />} />
          <Bar dataKey="revenueSatang" fill={BAR} radius={[0, 4, 4, 0]} barSize={24}>
            <LabelList
              dataKey="revenueSatang"
              position="right"
              formatter={(v) => {
                const n = Number(v);
                const pct = total > 0 ? Math.round((n / total) * 100) : 0;
                return `${formatBaht(n)} (${pct}%)`;
              }}
              style={{ fill: INK_2, fontSize: 12 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
