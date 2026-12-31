"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import { Pencil, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { setProductActive } from "@/lib/actions/products";
import { formatBaht } from "@/lib/money";
import type { ProductRow } from "@/lib/queries/catalog";
import { ProductImage } from "@/components/product-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProductDialog, type CategoryOption } from "./product-dialog";

export function ProductManager({
  products,
  categories,
}: {
  products: ProductRow[];
  categories: CategoryOption[];
}) {
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dialog, setDialog] = useState<{ product: ProductRow | null } | null>(null);
  const [, startTransition] = useTransition();
  const [optimistic, setOptimisticActive] = useOptimistic(
    products,
    (state, update: { id: number; active: boolean }) =>
      state.map((p) => (p.id === update.id ? { ...p, isActive: update.active } : p)),
  );

  const filterItems = useMemo(
    () => [
      { value: "all", label: "ทุกหมวด" },
      ...categories.map((c) => ({ value: String(c.id), label: c.name })),
    ],
    [categories],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("th");
    return optimistic.filter(
      (p) =>
        (categoryFilter === "all" || String(p.categoryId) === categoryFilter) &&
        (q === "" || p.name.toLocaleLowerCase("th").includes(q)),
    );
  }, [optimistic, query, categoryFilter]);

  function toggleActive(product: ProductRow, active: boolean) {
    startTransition(async () => {
      setOptimisticActive({ id: product.id, active });
      const res = await setProductActive({ id: product.id, active });
      if (res.ok) toast.success(`${active ? "เปิด" : "ปิด"}การขาย "${product.name}" แล้ว`);
      else toast.error(res.error);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อสินค้า"
            aria-label="ค้นหาชื่อสินค้า"
            className="pl-9"
          />
        </div>
        <Select
          value={categoryFilter}
          onValueChange={(v) => setCategoryFilter((v as string | null) ?? "all")}
          items={filterItems}
        >
          <SelectTrigger className="w-44" aria-label="กรองตามหมวด">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {filterItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={() => setDialog({ product: null })} disabled={categories.length === 0}>
          <Plus aria-hidden />
          เพิ่มสินค้า
        </Button>
      </div>

      {categories.length === 0 && (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
          ยังไม่มีหมวดสินค้า ให้เพิ่มหมวดที่หน้า “จัดการหมวด” ก่อน
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border bg-card shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 pl-4">รูป</TableHead>
              <TableHead>ชื่อสินค้า</TableHead>
              <TableHead>หมวด</TableHead>
              <TableHead className="text-right">ราคาขาย</TableHead>
              <TableHead className="text-right">ราคาทุน</TableHead>
              <TableHead>สถานะ</TableHead>
              <TableHead className="w-14 pr-4">
                <span className="sr-only">แก้ไข</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                  {products.length === 0 ? "ยังไม่มีสินค้า" : "ไม่พบสินค้าที่ค้นหา"}
                </TableCell>
              </TableRow>
            ) : (
              visible.map((p) => (
                <TableRow key={p.id} className={p.isActive ? undefined : "text-muted-foreground"}>
                  <TableCell className="pl-4">
                    <ProductImage src={p.imageUrl} alt={p.name} className="size-12" sizes="48px" />
                  </TableCell>
                  <TableCell className="max-w-64 font-medium whitespace-normal">{p.name}</TableCell>
                  <TableCell>{p.categoryName}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatBaht(p.priceSatang)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {p.costSatang === null ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      formatBaht(p.costSatang)
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={p.isActive}
                        onCheckedChange={(checked) => toggleActive(p, checked)}
                        aria-label={`เปิดขาย ${p.name}`}
                      />
                      <Badge variant={p.isActive ? "secondary" : "outline"}>
                        {p.isActive ? "เปิดขาย" : "ปิดขาย"}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="pr-4">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`แก้ไข ${p.name}`}
                      onClick={() => setDialog({ product: p })}
                    >
                      <Pencil aria-hidden />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <p className="text-sm text-muted-foreground">
        แสดง {visible.length} จาก {products.length} รายการ
      </p>

      <ProductDialog
        open={dialog !== null}
        product={dialog?.product ?? null}
        categories={categories}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}
