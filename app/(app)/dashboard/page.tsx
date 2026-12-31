import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { describeRange, previousRange, resolveRange } from "@/lib/date-range";
import {
  getRecentBills,
  getSalesByCategory,
  getSalesSeries,
  getSummary,
  getTopProducts,
} from "@/lib/queries/dashboard";
import { CategoryChart } from "./category-chart";
import { RangePicker } from "./range-picker";
import { RecentBills } from "./recent-bills";
import { SalesChart } from "./sales-chart";
import { StatCards } from "./stat-cards";
import { TopProducts } from "./top-products";

export const metadata: Metadata = { title: "Dashboard" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-7xl p-4 md:p-6">
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

async function DashboardContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  // "วันนี้" ขึ้นกับเวลาปัจจุบัน ต้องคำนวณตอน request เท่านั้น
  await connection();
  const range = resolveRange({ range: first(sp.range), from: first(sp.from), to: first(sp.to) });
  const prev = previousRange(range);

  const [summary, prevSummary, series, top, byCategory, bills] = await Promise.all([
    getSummary(range),
    getSummary(prev),
    getSalesSeries(range),
    getTopProducts(range),
    getSalesByCategory(range),
    getRecentBills(range),
  ]);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`ยอดขาย ${describeRange(range)} (ไม่นับบิลที่ยกเลิก)`}
      />
      <div className="mb-6">
        <RangePicker current={range.key} from={range.from} to={range.to} />
      </div>

      <StatCards current={summary} previous={prevSummary} prevLabel={describeRange(prev)} />

      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <section className="rounded-2xl border bg-card p-5 shadow-xs xl:col-span-3">
          <h2 className="mb-4 font-semibold">
            {series.unit === "hour" ? "ยอดขายรายชั่วโมง" : "ยอดขายรายวัน"}
          </h2>
          <SalesChart unit={series.unit} points={series.points} />
        </section>
        <section className="rounded-2xl border bg-card p-5 shadow-xs xl:col-span-2">
          <h2 className="mb-4 font-semibold">ยอดขายตามหมวด</h2>
          <CategoryChart data={byCategory} />
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border bg-card shadow-xs">
          <h2 className="px-5 pt-5 pb-3 font-semibold">สินค้าขายดี 10 อันดับ</h2>
          <TopProducts items={top} />
        </section>
        <section className="rounded-2xl border bg-card shadow-xs">
          <h2 className="px-5 pt-5 pb-3 font-semibold">บิลล่าสุด</h2>
          <RecentBills bills={bills} />
        </section>
      </div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-16 w-72 rounded-xl" />
      <Skeleton className="h-11 w-96 max-w-full rounded-xl" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  );
}
