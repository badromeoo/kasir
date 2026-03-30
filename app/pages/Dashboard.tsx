"use client";

import { useState } from "react";
import { usePOS, OrderType } from "@/context/POSContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Search, Plus, Minus, Trash2, ArrowUpDown, ShoppingCart, UtensilsCrossed, ShoppingBag, X } from "lucide-react";
import { toast } from "sonner";

export default function Dashboard() {
  const { menuItems, categories, cart, addToCart, removeFromCart, updateCartQuantity, clearCart, cartTotal, createOrder, editingOrderId, updatePendingOrder } = usePOS();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortAsc, setSortAsc] = useState(true);
  const [showOrderDialog, setShowOrderDialog] = useState(false);
  const [orderType, setOrderType] = useState<OrderType>("DINE_IN");
  const [customerName, setCustomerName] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [showMobileCart, setShowMobileCart] = useState(false);

  const cartItemCount = cart.reduce((sum, c) => sum + c.quantity, 0);

  const filtered = menuItems
    .filter((m) => m.inStock)
    .filter((m) => selectedCategory === "All" || m.category === selectedCategory)
    .filter((m) => m.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (sortAsc ? a.price - b.price : b.price - a.price));

  const openOrderDialog = (type: OrderType) => {
    if (editingOrderId) {
      updatePendingOrder();
      toast.success("Order updated!");
      setShowMobileCart(false);
      return;
    }
    setOrderType(type);
    setCustomerName("");
    setTableNumber("");
    setShowMobileCart(false);
    setShowOrderDialog(true);
  };

  const handleCreateOrder = () => {
    if (orderType === "DINE_IN" && !tableNumber.trim()) {
      toast.error("Nomor meja wajib diisi untuk Dine In!");
      return;
    }
    if (orderType === "TAKE_AWAY" && !customerName.trim()) {
      toast.error("Nama pelanggan wajib diisi untuk Take Away!");
      return;
    }
    const id = createOrder(orderType, customerName.trim() || undefined, tableNumber.trim() || undefined);
    if (id) {
      toast.success(`Order ${id} dibuat sebagai ${orderType === "DINE_IN" ? "Dine In" : "Take Away"}`);
    }
    setShowOrderDialog(false);
  };

  const fmt = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

  /* Shared cart items list */
  const cartItems = (
    <div className="flex-1 overflow-auto p-4 space-y-2">
      {cart.length === 0 && <p className="text-muted-foreground text-sm text-center py-8">Keranjang kosong</p>}
      {cart.map((c) => (
        <div key={c.menuItem.id} className="flex items-center gap-2 p-2 rounded-md bg-muted/50">
          <span className="text-lg">{c.menuItem.image}</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate text-foreground">{c.menuItem.name}</p>
            <p className="text-xs text-muted-foreground">{fmt(c.menuItem.price)}</p>
          </div>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => updateCartQuantity(c.menuItem.id, c.quantity - 1)}>
              <Minus className="w-3 h-3" />
            </Button>
            <span className="text-sm font-medium w-6 text-center">{c.quantity}</span>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => updateCartQuantity(c.menuItem.id, c.quantity + 1)}>
              <Plus className="w-3 h-3" />
            </Button>
            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => removeFromCart(c.menuItem.id)}>
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );

  /* Shared cart footer (total + action buttons) */
  const cartFooter = (
    <div className="p-4 border-t space-y-3">
      <div className="flex justify-between font-semibold text-foreground">
        <span>Total</span>
        <span className="text-primary">{fmt(cartTotal)}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" disabled={cart.length === 0} onClick={() => openOrderDialog("DINE_IN")} className="gap-1">
          <UtensilsCrossed className="w-4 h-4" />
          {editingOrderId ? "Update" : "Dine In"}
        </Button>
        <Button disabled={cart.length === 0} onClick={() => openOrderDialog("TAKE_AWAY")} className="gap-1">
          <ShoppingBag className="w-4 h-4" />
          Take Away
        </Button>
      </div>
      {cart.length > 0 && (
        <Button variant="ghost" className="w-full text-muted-foreground" onClick={clearCart}>
          Clear Cart
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-3.5rem)]">
      {/* Menu area */}
      <div className="flex-1 flex flex-col p-4 overflow-auto pb-24 lg:pb-4">
        <div className="flex flex-wrap gap-2 mb-4">
          <div className="relative flex-1 min-w-50">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Cari menu..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Button variant="outline" size="sm" onClick={() => setSortAsc(!sortAsc)}>
            <ArrowUpDown className="w-4 h-4 mr-1" /> {sortAsc ? "Low→High" : "High→Low"}
          </Button>
        </div>

        <div className="flex gap-2 mb-4 flex-wrap">
          {["All", ...categories].map((cat) => (
            <Button key={cat} size="sm" variant={selectedCategory === cat ? "default" : "outline"} onClick={() => setSelectedCategory(cat)}>
              {cat}
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          {filtered.map((item) => (
            <button key={item.id} onClick={() => addToCart(item)} className="pos-card p-3 text-left flex flex-col items-center gap-2 hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring">
              <span className="text-3xl">{item.image}</span>
              <span className="font-medium text-sm text-center text-foreground">{item.name}</span>
              <Badge variant="secondary" className="text-xs">
                {item.category}
              </Badge>
              <span className="font-semibold text-primary text-sm">{fmt(item.price)}</span>
            </button>
          ))}
          {filtered.length === 0 && <p className="col-span-full text-center text-muted-foreground py-8">Tidak ada item</p>}
        </div>
      </div>

      {/* Desktop Cart Panel (lg+) */}
      <div className="hidden lg:flex w-80 xl:w-96 border-l bg-card flex-col shrink-0">
        <div className="p-4 border-b flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-foreground">{editingOrderId ? `Editing ${editingOrderId}` : "Current Order"}</h2>
        </div>
        {cartItems}
        {cartFooter}
      </div>

      {/* Mobile/Tablet Floating Cart Button */}
      <button
        className="lg:hidden fixed bottom-5 right-5 z-40 flex items-center justify-center w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:opacity-90 active:scale-95 transition-transform"
        onClick={() => setShowMobileCart(true)}
      >
        <ShoppingCart className="w-6 h-6" />
        {cartItemCount > 0 && <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-xs font-bold rounded-full min-w-5 h-5 flex items-center justify-center px-1">{cartItemCount}</span>}
      </button>

      {/* Mobile/Tablet Cart Sheet */}
      <Sheet open={showMobileCart} onOpenChange={setShowMobileCart}>
        <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col" hideDefaultTitle>
          <SheetHeader className="p-4 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-primary" />
                <SheetTitle className="text-base">{editingOrderId ? `Editing ${editingOrderId}` : "Current Order"}</SheetTitle>
              </div>
              {/* <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setShowMobileCart(false)}>
                <X className="w-4 h-4" />
              </Button> */}
            </div>
          </SheetHeader>
          {cartItems}
          {cartFooter}
        </SheetContent>
      </Sheet>

      {/* Order Creation Dialog */}
      <Dialog open={showOrderDialog} onOpenChange={setShowOrderDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{orderType === "DINE_IN" ? "🍽 Dine In Order" : "🛍 Take Away Order"}</DialogTitle>
            <DialogDescription>{orderType === "DINE_IN" ? "Isi detail order Dine In. Nomor meja wajib diisi." : "Isi detail order Take Away. Nama pelanggan wajib diisi."}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="customerName">Atas Nama {orderType === "TAKE_AWAY" ? <span className="text-destructive">*</span> : "(opsional)"}</Label>
              <Input id="customerName" placeholder="Nama pelanggan" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tableNumber">Nomor Meja {orderType === "DINE_IN" ? <span className="text-destructive">*</span> : "(opsional)"}</Label>
              <Input id="tableNumber" placeholder="Contoh: 1, 2, 3..." value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} />
            </div>
            <div className="bg-muted rounded-lg p-3 space-y-1">
              <p className="text-sm font-medium text-foreground">Ringkasan Order</p>
              <p className="text-xs text-muted-foreground">{cart.length} item</p>
              <p className="text-sm font-semibold text-primary">{fmt(cartTotal)}</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowOrderDialog(false)}>
              Batal
            </Button>
            <Button onClick={handleCreateOrder}>Buat Order</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
