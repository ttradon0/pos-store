import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { listCategoriesWithCounts, listSellableProducts } from "@/lib/queries/catalog";
import { SellScreen } from "./sell-screen";

export const metadata: Metadata = { title: "ขายสินค้า" };

export default function SellPage() {
  return (
    <Suspense fallback={<SellSkeleton />}>
      <SellData />
    </Suspense>
  );
}

async function SellData() {
  const [products, categories] = await Promise.all([
    listSellableProducts(),
    listCategoriesWithCounts(),
  ]);
  return (
    <SellScreen
      products={products}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
    />
  );
}

function SellSkeleton() {
  return (
    <div className="flex gap-4 p-4 md:p-6">
      <div className="flex flex-1 flex-col gap-4">
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-2/3 rounded-xl" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />
          ))}
        </div>
      </div>
      <Skeleton className="hidden h-[70svh] w-96 rounded-2xl lg:block" />
    </div>
  );
}
