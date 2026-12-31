import { formatBaht } from "@/lib/money";
import type { TopProduct } from "@/lib/queries/dashboard";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function TopProducts({ items }: { items: TopProduct[] }) {
  if (items.length === 0) {
    return <p className="px-5 pb-6 text-muted-foreground">ยังไม่มียอดขายในช่วงนี้</p>;
  }
  return (
    <div className="overflow-x-auto pb-2">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10 pl-5">#</TableHead>
            <TableHead>สินค้า</TableHead>
            <TableHead className="text-right">จำนวน</TableHead>
            <TableHead className="pr-5 text-right">ยอดเงิน</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((p, i) => (
            <TableRow key={p.productId}>
              <TableCell className="pl-5 text-muted-foreground tabular-nums">{i + 1}</TableCell>
              <TableCell className="font-medium whitespace-normal">{p.name}</TableCell>
              <TableCell className="text-right tabular-nums">
                {p.quantity.toLocaleString("en-US")}
              </TableCell>
              <TableCell className="pr-5 text-right tabular-nums">
                {formatBaht(p.revenueSatang)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
