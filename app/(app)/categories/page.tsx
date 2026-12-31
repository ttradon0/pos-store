import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { listCategoriesWithCounts } from "@/lib/queries/catalog";
import { CategoryManager } from "./category-manager";

export const metadata: Metadata = { title: "จัดการหมวด" };

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      <PageHeader title="จัดการหมวด" description="เพิ่ม แก้ชื่อ เรียงลำดับ และลบหมวดสินค้า" />
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <CategoriesData />
      </Suspense>
    </div>
  );
}

async function CategoriesData() {
  const categories = await listCategoriesWithCounts();
  return <CategoryManager categories={categories} />;
}
