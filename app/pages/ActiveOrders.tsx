"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { usePOS, Order, PaymentMethod } from "@/context/POSContext";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Pencil, CheckCircle, Banknote, CreditCard, Printer, User, Hash, Wifi, WifiOff, Loader2 } from "lucide-react";
import { connectQZTray, getQZPrinters, printReceiptViaQZ } from "@/lib/qzPrinter";

export default function ActiveOrders() {
  const { orders, completeOrder, editOrder } = usePOS();
  const router = useRouter();
  const pending = orders.filter((o) => o.status === "PENDING");
  const [paymentDialogOrderId, setPaymentDialogOrderId] = useState<string | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  // QZ Tray state
  const [qzStatus, setQzStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [qzPrinters, setQzPrinters] = useState<string[]>([]);
  const [qzSelectedPrinter, setQzSelectedPrinter] = useState<string>("");
  const [qzPrinting, setQzPrinting] = useState(false);

  const fmt = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

  const handleEdit = (id: string) => {
    editOrder(id);
    router.push("/");
  };

  const handleSelectPayment = (method: PaymentMethod) => {
    if (!paymentDialogOrderId) return;
    completeOrder(paymentDialogOrderId, method);
    toast.success(`Order ${paymentDialogOrderId} selesai (${method === "CASH" ? "Cash" : "Credit Card"})!`);
    setPaymentDialogOrderId(null);
  };

  const handleQZConnect = async () => {
    setQzStatus("connecting");
    try {
      await connectQZTray();
      const printers = await getQZPrinters();
      setQzPrinters(printers);
      const saved = typeof window !== "undefined" ? localStorage.getItem("qz-printer") : null;
      const initial = saved && printers.includes(saved) ? saved : (printers[0] ?? "");
      setQzSelectedPrinter(initial);
      setQzStatus("connected");
    } catch {
      setQzStatus("error");
      toast.error("Tidak bisa terhubung ke QZ Tray. Pastikan QZ Tray sudah berjalan di komputer ini.");
    }
  };

  const handleQZPrint = async () => {
    if (!receiptOrder || !qzSelectedPrinter) return;
    setQzPrinting(true);
    try {
      await printReceiptViaQZ(qzSelectedPrinter, receiptOrder);
      if (typeof window !== "undefined") localStorage.setItem("qz-printer", qzSelectedPrinter);
      toast.success("Struk berhasil dikirim ke printer!");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Gagal mencetak: ${msg}`);
    } finally {
      setQzPrinting(false);
    }
  };

  const handlePrint = () => {
    if (!receiptRef.current) return;
    const printWindow = window.open("", "_blank", "width=350,height=600");
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Struk - ${receiptOrder?.id}</title>
          <style>
            body { font-family: 'Courier New', monospace; font-size: 12px; padding: 10px; margin: 0; width: 280px; }
            .center { text-align: center; }
            .bold { font-weight: bold; }
            .line { border-top: 1px dashed #000; margin: 8px 0; }
            .row { display: flex; justify-content: space-between; margin: 2px 0; }
            .total { font-size: 14px; font-weight: bold; }
            h2 { margin: 4px 0; }
            p { margin: 2px 0; }
          </style>
        </head>
        <body>${receiptRef.current.innerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  return (
    <div className="p-4 md:p-6">
      <h1 className="text-xl font-bold mb-4 text-foreground">Active Orders</h1>
      {pending.length === 0 ? (
        <p className="text-muted-foreground">Tidak ada order yang aktif.</p>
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
                <TableHead>Waktu</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pending.map((o) => (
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
                  <TableCell className="text-muted-foreground text-sm">{o.createdAt.toLocaleTimeString()}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setReceiptOrder(o)} title="Cetak Struk">
                        <Printer className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleEdit(o.id)}>
                        <Pencil className="w-3 h-3 mr-1" /> Edit
                      </Button>
                      <Button size="sm" onClick={() => setPaymentDialogOrderId(o.id)}>
                        <CheckCircle className="w-3 h-3 mr-1" /> Bayar
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Payment Method Dialog */}
      <Dialog open={!!paymentDialogOrderId} onOpenChange={(open) => !open && setPaymentDialogOrderId(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pilih Metode Pembayaran</DialogTitle>
            <DialogDescription>Pilih metode pembayaran untuk menyelesaikan order ini.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <Button variant="outline" className="h-24 flex flex-col gap-2" onClick={() => handleSelectPayment("CASH")}>
              <Banknote className="w-8 h-8 text-primary" />
              <span className="font-semibold">Cash</span>
            </Button>
            <Button variant="outline" className="h-24 flex flex-col gap-2" onClick={() => handleSelectPayment("CREDIT_CARD")}>
              <CreditCard className="w-8 h-8 text-primary" />
              <span className="font-semibold">Credit Card</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Receipt Dialog */}
      <Dialog open={!!receiptOrder} onOpenChange={(open) => !open && setReceiptOrder(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Struk Order</DialogTitle>
            <DialogDescription>Preview struk untuk order {receiptOrder?.id}</DialogDescription>
          </DialogHeader>
          {receiptOrder && (
            <div className="border rounded-lg p-4 bg-white text-black">
              <div ref={receiptRef}>
                <div className="center">
                  <h2 className="text-base font-bold">QuickPOS</h2>
                  <p className="text-xs text-gray-500">Struk Pembelian</p>
                </div>
                <div className="line" style={{ borderTop: "1px dashed #000", margin: "8px 0" }} />
                <div className="text-xs space-y-1">
                  <div className="row flex justify-between">
                    <span>Order ID:</span>
                    <span className="bold font-semibold">{receiptOrder.id}</span>
                  </div>
                  <div className="row flex justify-between">
                    <span>Tipe:</span>
                    <span>{receiptOrder.orderType === "DINE_IN" ? "Dine In" : "Take Away"}</span>
                  </div>
                  {receiptOrder.customerName && (
                    <div className="row flex justify-between">
                      <span>Nama:</span>
                      <span>{receiptOrder.customerName}</span>
                    </div>
                  )}
                  {receiptOrder.tableNumber && (
                    <div className="row flex justify-between">
                      <span>Meja:</span>
                      <span>{receiptOrder.tableNumber}</span>
                    </div>
                  )}
                  <div className="row flex justify-between">
                    <span>Waktu:</span>
                    <span>{receiptOrder.createdAt.toLocaleString("id-ID")}</span>
                  </div>
                </div>
                <div className="line" style={{ borderTop: "1px dashed #000", margin: "8px 0" }} />
                <div className="text-xs space-y-1">
                  {receiptOrder.items.map((item) => (
                    <div key={item.menuItem.id} className="flex justify-between">
                      <span>
                        {item.menuItem.name} x{item.quantity}
                      </span>
                      <span>{fmt(item.menuItem.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <div className="line" style={{ borderTop: "1px dashed #000", margin: "8px 0" }} />
                <div className="row flex justify-between total text-sm font-bold">
                  <span>TOTAL</span>
                  <span>{fmt(receiptOrder.total)}</span>
                </div>
                {receiptOrder.paymentMethod && (
                  <div className="row flex justify-between text-xs mt-1">
                    <span>Bayar:</span>
                    <span>{receiptOrder.paymentMethod === "CASH" ? "Cash" : "Credit Card"}</span>
                  </div>
                )}
                <div className="line" style={{ borderTop: "1px dashed #000", margin: "8px 0" }} />
                <p className="center text-center text-xs text-gray-500 mt-2">Terima kasih!</p>
              </div>
            </div>
          )}
          <Separator />
          {/* QZ Tray Thermal Print Panel */}
          <div className="rounded-md border px-3 py-2 space-y-2 bg-muted/40">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">Cetak via QZ Tray (Thermal)</span>
              {qzStatus === "connected" ? (
                <span className="flex items-center gap-1 text-xs text-green-600">
                  <Wifi className="w-3 h-3" /> Terhubung
                </span>
              ) : qzStatus === "error" ? (
                <span className="flex items-center gap-1 text-xs text-destructive">
                  <WifiOff className="w-3 h-3" /> Gagal
                </span>
              ) : qzStatus === "connecting" ? (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Loader2 className="w-3 h-3 animate-spin" /> Menghubungkan...
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">Belum terhubung</span>
              )}
            </div>
            {qzStatus !== "connected" ? (
              <Button size="sm" variant="outline" className="w-full" onClick={handleQZConnect} disabled={qzStatus === "connecting"}>
                {qzStatus === "connecting" ? (
                  <>
                    <Loader2 className="w-3 h-3 mr-1 animate-spin" /> Menghubungkan...
                  </>
                ) : (
                  "Hubungkan QZ Tray"
                )}
              </Button>
            ) : (
              <div className="flex gap-2">
                <Select value={qzSelectedPrinter} onValueChange={setQzSelectedPrinter}>
                  <SelectTrigger className="h-8 text-xs flex-1">
                    <SelectValue placeholder="Pilih printer..." />
                  </SelectTrigger>
                  <SelectContent>
                    {qzPrinters.map((p) => (
                      <SelectItem key={p} value={p} className="text-xs">
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" onClick={handleQZPrint} disabled={!qzSelectedPrinter || qzPrinting} className="gap-1">
                  {qzPrinting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Printer className="w-3 h-3" />}
                  Cetak
                </Button>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReceiptOrder(null)}>
              Tutup
            </Button>
            <Button onClick={handlePrint} variant="secondary" className="gap-1">
              <Printer className="w-4 h-4" /> Print Browser
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
