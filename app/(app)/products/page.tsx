import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { listCategoriesWithCounts, listProducts } from "@/lib/queries/catalog";
import { ProductManager } from "./product-manager";

export const metadata: Metadata = { title: "จัดการสินค้า" };

export default function ProductsPage() {
  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <PageHeader title="จัดการสินค้า" description="เพิ่ม แก้ไข และเปิด/ปิดการขายสินค้า" />
      <Suspense fallback={<Skeleton className="h-[480px] w-full rounded-2xl" />}>
        <ProductsData />
      </Suspense>
    </div>
  );
}

async function ProductsData() {
  const [products, categories] = await Promise.all([listProducts(), listCategoriesWithCounts()]);
  return (
    <ProductManager
      products={products}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
    />
  );
}
