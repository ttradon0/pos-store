import { json, unauthorized } from "@/lib/api/respond";
import { previousRange, resolveRange } from "@/lib/date-range";
import {
  getRecentBills,
  getSalesByCategory,
  getSalesSeries,
  getSummary,
  getTopProducts,
} from "@/lib/queries/dashboard";

export async function GET(request: Request) {
  const denied = await unauthorized();
  if (denied) return denied;

  const sp = new URL(request.url).searchParams;
  const range = resolveRange({
    range: sp.get("range") ?? undefined,
    from: sp.get("from") ?? undefined,
    to: sp.get("to") ?? undefined,
  });

  const [summary, previous, series, topProducts, byCategory, bills] = await Promise.all([
    getSummary(range),
    getSummary(previousRange(range)),
    getSalesSeries(range),
    getTopProducts(range),
    getSalesByCategory(range),
    getRecentBills(range),
  ]);

  return json({
    ok: true,
    data: {
      range: { key: range.key, from: range.from, to: range.to },
      summary,
      previous,
      series,
      topProducts,
      byCategory,
      bills,
    },
  });
}
