import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { formatBaht } from "@/lib/money";
import type { Summary } from "@/lib/queries/dashboard";
import { cn } from "@/lib/utils";

function Change({ current, previous }: { current: number; previous: number }) {
  if (previous === 0) {
    return (
      <span className="text-sm text-muted-foreground">
        {current === 0 ? "ไม่มียอดทั้งสองช่วง" : "ช่วงก่อนหน้าไม่มียอด"}
      </span>
    );
  }
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  const rounded = Math.round(pct * 10) / 10;
  const Icon = rounded > 0 ? TrendingUp : rounded < 0 ? TrendingDown : Minus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-sm font-medium tabular-nums",
        rounded > 0 && "text-emerald-700",
        rounded < 0 && "text-red-700",
        rounded === 0 && "text-muted-foreground",
      )}
    >
      <Icon className="size-4" aria-hidden />
      {rounded > 0 ? "+" : ""}
      {rounded.toLocaleString("en-US", { maximumFractionDigits: 1 })}%
    </span>
  );
}

function StatCard({
  label,
  value,
  current,
  previous,
  note,
}: {
  label: string;
  value: string;
  current: number;
  previous: number;
  note?: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border bg-card p-5 shadow-xs">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold tabular-nums md:text-3xl">{value}</p>
      <Change current={current} previous={previous} />
      {note && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{note}</p>}
    </div>
  );
}

export function StatCards({
  current,
  previous,
  prevLabel,
}: {
  current: Summary;
  previous: Summary;
  prevLabel: string;
}) {
  const profitNote =
    current.uncostedLines > 0
      ? `คิดเฉพาะสินค้าที่มีราคาทุน (มี ${current.uncostedLines} รายการขายที่ไม่มีราคาทุน ไม่นับรวม)`
      : "คิดเฉพาะสินค้าที่มีราคาทุน";
  return (
    <div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="ยอดขาย"
          value={formatBaht(current.revenueSatang)}
          current={current.revenueSatang}
          previous={previous.revenueSatang}
        />
        <StatCard
          label="จำนวนบิล"
          value={current.billCount.toLocaleString("en-US")}
          current={current.billCount}
          previous={previous.billCount}
        />
        <StatCard
          label="ยอดเฉลี่ยต่อบิล"
          value={formatBaht(current.avgBillSatang)}
          current={current.avgBillSatang}
          previous={previous.avgBillSatang}
        />
        <StatCard
          label="กำไร"
          value={formatBaht(current.profitSatang)}
          current={current.profitSatang}
          previous={previous.profitSatang}
          note={profitNote}
        />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">% เทียบกับช่วงก่อนหน้า ({prevLabel})</p>
    </div>
  );
}
