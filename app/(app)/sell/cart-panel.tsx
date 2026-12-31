"use client";

import { useState } from "react";
import { Loader2, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { formatBaht } from "@/lib/money";
import type { SellProduct } from "@/lib/queries/catalog";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export type CartLine = { product: SellProduct; quantity: number };

const MAX_QTY = 9999;

export function CartPanel({
  lines,
  itemCount,
  totalSatang,
  saving,
  onSetQuantity,
  onRemove,
  onClear,
  onSave,
}: {
  lines: CartLine[];
  itemCount: number;
  totalSatang: number;
  saving: boolean;
  onSetQuantity: (id: number, qty: number) => void;
  onRemove: (id: number) => void;
  onClear: () => void;
  onSave: () => void;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const empty = lines.length === 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b py-4 pr-14 pl-5 lg:pr-5">
        <h2 className="text-lg font-semibold">ตะกร้า</h2>
        <span className="text-sm text-muted-foreground">{lines.length} รายการ</span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {empty ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
            <ShoppingCart className="size-10" aria-hidden />
            <p>ยังไม่มีสินค้าในตะกร้า</p>
            <p className="text-sm">กดที่การ์ดสินค้าเพื่อเพิ่ม</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {lines.map((line) => (
              <CartItem
                key={line.product.id}
                line={line}
                onSetQuantity={onSetQuantity}
                onRemove={onRemove}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="border-t bg-card px-5 pt-4 pb-5">
        <dl className="mb-4 flex flex-col gap-1">
          <div className="flex justify-between text-muted-foreground">
            <dt>จำนวนชิ้นรวม</dt>
            <dd className="tabular-nums">{itemCount.toLocaleString("en-US")} ชิ้น</dd>
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="text-lg font-semibold">ยอดรวม</dt>
            <dd className="text-3xl font-bold tabular-nums" aria-live="polite">
              {formatBaht(totalSatang)}
            </dd>
          </div>
        </dl>
        <Button
          size="lg"
          className="h-16 w-full text-lg"
          onClick={onSave}
          disabled={empty || saving}
          aria-keyshortcuts="Control+Enter"
        >
          {saving && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {saving ? "กำลังบันทึก…" : "บันทึกการขาย"}
        </Button>
        <div className="mt-2 flex items-center justify-between gap-2">
          <Button
            variant="outline"
            onClick={() => setConfirmClear(true)}
            disabled={empty || saving}
          >
            <Trash2 aria-hidden />
            ล้างตะกร้า
          </Button>
          <span className="hidden text-xs text-muted-foreground md:inline">
            <kbd className="rounded border bg-muted px-1.5 py-0.5 font-sans">Ctrl</kbd>+
            <kbd className="rounded border bg-muted px-1.5 py-0.5 font-sans">Enter</kbd> บันทึก
          </span>
        </div>
      </div>

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ล้างตะกร้า?</AlertDialogTitle>
            <AlertDialogDescription>
              สินค้า {lines.length} รายการในตะกร้าจะถูกเอาออกทั้งหมด
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => {
                onClear();
                setConfirmClear(false);
              }}
            >
              ล้างตะกร้า
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CartItem({
  line,
  onSetQuantity,
  onRemove,
}: {
  line: CartLine;
  onSetQuantity: (id: number, qty: number) => void;
  onRemove: (id: number) => void;
}) {
  const { product, quantity } = line;
  // ค่าที่กำลังพิมพ์ในช่องจำนวน (null = แสดงค่าจริงจากตะกร้า)
  const [draft, setDraft] = useState<string | null>(null);

  function commitDraft() {
    if (draft === null) return;
    const n = Number.parseInt(draft, 10);
    if (Number.isFinite(n) && n > 0) onSetQuantity(product.id, Math.min(MAX_QTY, n));
    setDraft(null);
  }

  return (
    <li className="rounded-xl border bg-background p-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="leading-snug font-medium">{product.name}</p>
          <p className="text-sm text-muted-foreground tabular-nums">
            {formatBaht(product.priceSatang)} / ชิ้น
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`ลบ ${product.name} ออกจากตะกร้า`}
          className="-mt-1 -mr-1 text-muted-foreground hover:text-destructive"
          onClick={() => onRemove(product.id)}
        >
          <Trash2 aria-hidden />
        </Button>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            aria-label={`ลด ${product.name}`}
            onClick={() =>
              quantity <= 1 ? onRemove(product.id) : onSetQuantity(product.id, quantity - 1)
            }
          >
            <Minus aria-hidden />
          </Button>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            aria-label={`จำนวน ${product.name}`}
            value={draft ?? String(quantity)}
            onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 4))}
            onFocus={(e) => e.target.select()}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                commitDraft();
              }
              if (e.key === "Escape") setDraft(null);
            }}
            className="h-11 w-16 rounded-lg border border-input bg-white text-center text-base font-semibold tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <Button
            variant="outline"
            size="icon"
            aria-label={`เพิ่ม ${product.name}`}
            disabled={quantity >= MAX_QTY}
            onClick={() => onSetQuantity(product.id, quantity + 1)}
          >
            <Plus aria-hidden />
          </Button>
        </div>
        <span className="font-semibold tabular-nums">
          {formatBaht(product.priceSatang * quantity)}
        </span>
      </div>
    </li>
  );
}
