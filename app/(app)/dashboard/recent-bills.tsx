"use client";

import { useState, useTransition } from "react";
import { ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { voidSale } from "@/lib/actions/sales";
import { formatBangkokDateTime } from "@/lib/date-range";
import { formatBaht } from "@/lib/money";
import type { RecentBill } from "@/lib/queries/dashboard";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

function StatusBadge({ status }: { status: RecentBill["status"] }) {
  return status === "completed" ? (
    <Badge variant="secondary">สำเร็จ</Badge>
  ) : (
    <Badge variant="outline" className="border-destructive/40 text-destructive">
      ยกเลิกแล้ว
    </Badge>
  );
}

export function RecentBills({ bills }: { bills: RecentBill[] }) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = bills.find((b) => b.id === selectedId) ?? null;

  if (bills.length === 0) {
    return <p className="px-5 pb-6 text-muted-foreground">ยังไม่มีบิลในช่วงนี้</p>;
  }

  return (
    <>
      <div className="overflow-x-auto pb-2">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="h-10 pl-5 font-medium">เวลา</th>
              <th className="h-10 text-right font-medium">จำนวนชิ้น</th>
              <th className="h-10 text-right font-medium">ยอดรวม</th>
              <th className="h-10 pl-4 font-medium">สถานะ</th>
              <th className="h-10 w-10 pr-3">
                <span className="sr-only">ดูรายละเอียด</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {bills.map((b) => (
              <tr
                key={b.id}
                onClick={() => setSelectedId(b.id)}
                className={cn(
                  "cursor-pointer border-b transition-colors last:border-0 hover:bg-muted/60",
                  b.status === "voided" && "text-muted-foreground",
                )}
              >
                <td className="h-12 pl-5 whitespace-nowrap tabular-nums">
                  {formatBangkokDateTime(b.createdAt)}
                </td>
                <td className="text-right tabular-nums">{b.itemCount}</td>
                <td
                  className={cn(
                    "text-right font-medium tabular-nums",
                    b.status === "voided" && "line-through",
                  )}
                >
                  {formatBaht(b.totalSatang)}
                </td>
                <td className="pl-4">
                  <StatusBadge status={b.status} />
                </td>
                <td className="pr-3">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`ดูรายละเอียดบิล #${b.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(b.id);
                    }}
                  >
                    <ChevronRight aria-hidden />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <BillDialog bill={selected} onClose={() => setSelectedId(null)} />
    </>
  );
}

function BillDialog({ bill, onClose }: { bill: RecentBill | null; onClose: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleVoid() {
    if (!bill) return;
    startTransition(async () => {
      const res = await voidSale({ id: bill.id });
      if (res.ok) {
        toast.success(`ยกเลิกบิล #${bill.id} แล้ว`);
        setConfirming(false);
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <>
      <Dialog open={bill !== null} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-lg">
          {bill && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  บิล #{bill.id} <StatusBadge status={bill.status} />
                </DialogTitle>
                <DialogDescription>
                  {formatBangkokDateTime(bill.createdAt)}
                  {bill.voidedAt && ` · ยกเลิกเมื่อ ${formatBangkokDateTime(bill.voidedAt)}`}
                </DialogDescription>
              </DialogHeader>
              <div className="max-h-[50svh] overflow-y-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 font-medium">สินค้า</th>
                      <th className="py-2 text-right font-medium">ราคา</th>
                      <th className="py-2 text-right font-medium">จำนวน</th>
                      <th className="py-2 text-right font-medium">รวม</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {bill.items.map((i) => (
                      <tr key={i.id} className="border-b last:border-0">
                        <td className="py-2 pr-2">{i.productName}</td>
                        <td className="py-2 text-right">{formatBaht(i.unitPriceSatang)}</td>
                        <td className="py-2 text-right">{i.quantity}</td>
                        <td className="py-2 text-right">{formatBaht(i.lineTotalSatang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-baseline justify-between border-t pt-3">
                <span className="text-muted-foreground">{bill.itemCount} ชิ้น</span>
                <span className="text-2xl font-bold tabular-nums">{formatBaht(bill.totalSatang)}</span>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={onClose}>
                  ปิด
                </Button>
                {bill.status === "completed" && (
                  <Button variant="destructive" onClick={() => setConfirming(true)}>
                    ยกเลิกบิล
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirming && bill !== null} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ยกเลิกบิล #{bill?.id}?</AlertDialogTitle>
            <AlertDialogDescription>
              ยอด {bill ? formatBaht(bill.totalSatang) : ""} จะไม่ถูกนับใน Dashboard อีก
              บิลยังเก็บไว้ในระบบพร้อมสถานะ “ยกเลิกแล้ว” และทำกลับคืนไม่ได้
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>ไม่ยกเลิก</AlertDialogCancel>
            <Button variant="destructive" onClick={handleVoid} disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden />}
              ยืนยันยกเลิกบิล
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
