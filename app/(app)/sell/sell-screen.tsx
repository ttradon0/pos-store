"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Search, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { createSale } from "@/lib/actions/sales";
import { formatBaht } from "@/lib/money";
import type { SellProduct } from "@/lib/queries/catalog";
import { cn } from "@/lib/utils";
import { ProductImage } from "@/components/product-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { CartPanel, type CartLine } from "./cart-panel";

type CategoryTab = { id: number; name: string };

const MAX_QTY = 9999;

export function SellScreen({
  products,
  categories,
}: {
  products: SellProduct[];
  categories: CategoryTab[];
}) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<number | "all">("all");
  // ตะกร้าเก็บแค่ productId → จำนวน (ราคาจริงคิดที่ server)
  const [cart, setCart] = useState<Map<number, number>>(() => new Map());
  const [cartOpen, setCartOpen] = useState(false);
  const [saving, startSaving] = useTransition();
  const savingRef = useRef(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const countByCategory = useMemo(() => {
    const m = new Map<number, number>();
    for (const p of products) m.set(p.categoryId, (m.get(p.categoryId) ?? 0) + 1);
    return m;
  }, [products]);

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("th");
    return products.filter(
      (p) =>
        (activeCategory === "all" || p.categoryId === activeCategory) &&
        (q === "" || p.name.toLocaleLowerCase("th").includes(q)),
    );
  }, [products, query, activeCategory]);

  const lines: CartLine[] = useMemo(
    () =>
      [...cart.entries()].flatMap(([id, quantity]) => {
        const product = productById.get(id);
        return product ? [{ product, quantity }] : [];
      }),
    [cart, productById],
  );
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const totalSatang = lines.reduce((sum, l) => sum + l.product.priceSatang * l.quantity, 0);

  const addToCart = useCallback((id: number) => {
    setCart((prev) => {
      const next = new Map(prev);
      next.set(id, Math.min(MAX_QTY, (prev.get(id) ?? 0) + 1));
      return next;
    });
  }, []);

  const setQuantity = useCallback((id: number, quantity: number) => {
    setCart((prev) => {
      const next = new Map(prev);
      if (quantity <= 0) next.delete(id);
      else next.set(id, Math.min(MAX_QTY, Math.floor(quantity)));
      return next;
    });
  }, []);

  const removeLine = useCallback((id: number) => {
    setCart((prev) => {
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const clearCart = useCallback(() => setCart(new Map()), []);

  const save = useCallback(() => {
    if (savingRef.current || lines.length === 0) return;
    savingRef.current = true;
    const items = lines.map((l) => ({ productId: l.product.id, quantity: l.quantity }));
    const expected = totalSatang;
    startSaving(async () => {
      try {
        const res = await createSale({ items });
        if (res.ok) {
          toast.success(`บันทึกแล้ว ${formatBaht(res.data.totalSatang)}`, {
            description:
              res.data.totalSatang !== expected
                ? "ราคาบางรายการเพิ่งถูกแก้ไข ยอดคิดตามราคาล่าสุด"
                : `${res.data.itemCount} ชิ้น`,
          });
          clearCart();
          setCartOpen(false);
        } else {
          toast.error(res.error);
        }
      } catch {
        toast.error("บันทึกไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่");
      } finally {
        savingRef.current = false;
      }
    });
  }, [lines, totalSatang, clearCart]);

  // คีย์ลัด: "/" โฟกัสช่องค้นหา, Ctrl+Enter (หรือ ⌘+Enter) บันทึก
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        save();
        return;
      }
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const el = e.target as HTMLElement | null;
        const typing =
          el?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el?.tagName ?? "");
        if (!typing) {
          e.preventDefault();
          searchRef.current?.focus();
          searchRef.current?.select();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [save]);

  const cartPanel = (
    <CartPanel
      lines={lines}
      itemCount={itemCount}
      totalSatang={totalSatang}
      saving={saving}
      onSetQuantity={setQuantity}
      onRemove={removeLine}
      onClear={clearCart}
      onSave={save}
    />
  );

  return (
    <div className="flex lg:h-svh">
      <section className="@container min-w-0 flex-1 p-4 pb-28 md:p-6 lg:overflow-y-auto lg:pb-6">
        <div className="relative mb-4">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQuery("");
              // Enter ในช่องค้นหา: ถ้าเหลือสินค้ารายการเดียว เพิ่มลงตะกร้าเลย
              if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && visible.length === 1) {
                addToCart(visible[0].id);
                setQuery("");
              }
            }}
            placeholder="ค้นหาชื่อสินค้า (กด / เพื่อค้นหา)"
            aria-label="ค้นหาชื่อสินค้า"
            className="h-12 rounded-xl pl-11 text-base"
          />
        </div>

        <div
          role="group"
          aria-label="หมวดสินค้า"
          className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
        >
          <CategoryPill
            label="ทั้งหมด"
            count={products.length}
            active={activeCategory === "all"}
            onClick={() => setActiveCategory("all")}
          />
          {categories.map((c) => (
            <CategoryPill
              key={c.id}
              label={c.name}
              count={countByCategory.get(c.id) ?? 0}
              active={activeCategory === c.id}
              onClick={() => setActiveCategory(c.id)}
            />
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">
            {products.length === 0
              ? "ยังไม่มีสินค้าที่เปิดขาย เพิ่มได้ที่หน้า “จัดการสินค้า”"
              : "ไม่พบสินค้าที่ค้นหา"}
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 @lg:grid-cols-3 @3xl:grid-cols-4 @5xl:grid-cols-5">
            {visible.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} quantity={cart.get(p.id) ?? 0} onAdd={addToCart} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* จอใหญ่: ตะกร้าด้านขวา */}
      <aside
        aria-label="ตะกร้าสินค้า"
        className="hidden w-80 shrink-0 border-l bg-card lg:flex lg:flex-col xl:w-96"
      >
        {cartPanel}
      </aside>

      {/* จอเล็ก: แถบสรุปด้านล่าง + Sheet ตะกร้า */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card p-3 shadow-[0_-4px_16px_rgba(20,20,19,0.06)] lg:hidden">
        <Button size="lg" className="w-full justify-between" onClick={() => setCartOpen(true)}>
          <span className="flex items-center gap-2">
            <ShoppingCart aria-hidden />
            ตะกร้า {itemCount > 0 && `(${itemCount} ชิ้น)`}
          </span>
          <span className="text-lg font-bold tabular-nums">{formatBaht(totalSatang)}</span>
        </Button>
      </div>
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent side="right" className="w-full p-0 sm:max-w-md">
          <SheetTitle className="sr-only">ตะกร้าสินค้า</SheetTitle>
          {cartPanel}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function CategoryPill({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-[15px] font-medium transition-colors",
        "outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-card text-foreground hover:bg-muted",
      )}
    >
      {label}
      <span
        className={cn(
          "min-w-6 rounded-full px-1.5 text-center text-xs leading-5 font-semibold tabular-nums",
          active ? "bg-white/60 text-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        {count}
      </span>
    </button>
  );
}

function ProductCard({
  product,
  quantity,
  onAdd,
}: {
  product: SellProduct;
  quantity: number;
  onAdd: (id: number) => void;
}) {
  const inCart = quantity > 0;
  return (
    <button
      type="button"
      onClick={() => onAdd(product.id)}
      aria-label={`เพิ่ม ${product.name} ราคา ${formatBaht(product.priceSatang)}${inCart ? ` (ในตะกร้า ${quantity})` : ""}`}
      className={cn(
        "group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border-2 bg-card p-2 text-left shadow-xs transition",
        "outline-none hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98]",
        inCart ? "border-primary" : "border-transparent ring-1 ring-border",
      )}
    >
      <ProductImage
        src={product.imageUrl}
        alt=""
        className="aspect-[4/3] w-full"
        sizes="(min-width: 1280px) 20vw, (min-width: 640px) 30vw, 45vw"
      />
      <div className="flex flex-1 flex-col gap-0.5 px-1 pt-2">
        <span className="line-clamp-2 leading-snug font-semibold">{product.name}</span>
        <span className="text-sm text-muted-foreground">{product.categoryName}</span>
        <span className="mt-auto pt-1 text-lg font-bold tabular-nums">
          {formatBaht(product.priceSatang)}
        </span>
      </div>
      {inCart && (
        <span
          aria-hidden
          className="absolute top-3 right-3 flex h-8 min-w-8 items-center justify-center rounded-full bg-primary px-2 text-sm font-bold text-primary-foreground shadow-sm tabular-nums"
        >
          {quantity}
        </span>
      )}
    </button>
  );
}
