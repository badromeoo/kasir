"use client";

import { usePOS } from "@/context/POSContext";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { User, Hash } from "lucide-react";

export default function OrderHistory() {
  const { orders } = usePOS();
  const completed = orders.filter((o) => o.status === "COMPLETED");
  const fmt = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

  return (
    <div className="p-4 md:p-6">
      <h1 className="text-xl font-bold mb-4 text-foreground">Order History</h1>
      {completed.length === 0 ? (
        <p className="text-muted-foreground">Belum ada order yang selesai.</p>
      ) : (
        <div className="pos-card overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Tipe</TableHead>
                <TableHead>Pelanggan</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Bayar</TableHead>
                <TableHead>Selesai</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {completed.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-mono text-sm">{o.id}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {o.orderType === "DINE_IN" ? "🍽 Dine In" : "🛍 Take Away"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      {o.customerName && (
                        <div className="flex items-center gap-1 text-sm">
                          <User className="w-3 h-3 text-muted-foreground" />
                          <span>{o.customerName}</span>
                        </div>
                      )}
                      {o.tableNumber && (
                        <div className="flex items-center gap-1 text-sm">
                          <Hash className="w-3 h-3 text-muted-foreground" />
                          <span>Meja {o.tableNumber}</span>
                        </div>
                      )}
                      {!o.customerName && !o.tableNumber && <span className="text-muted-foreground text-xs">-</span>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {o.items.map((i) => (
                        <Badge key={i.menuItem.id} variant="secondary" className="text-xs">
                          {i.menuItem.name} ×{i.quantity}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="font-semibold text-primary">{fmt(o.total)}</TableCell>
                  <TableCell>
                    <Badge variant={o.paymentMethod === "CASH" ? "secondary" : "default"} className="text-xs">
                      {o.paymentMethod === "CASH" ? "💵 Cash" : "💳 Credit Card"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{o.completedAt?.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
