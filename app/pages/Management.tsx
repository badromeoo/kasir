"use client";

import { useState } from "react";
import { usePOS } from "@/context/POSContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function Management() {
  const { menuItems, categories, addMenuItem, updateMenuItem, deleteMenuItem, addCategory, deleteCategory } = usePOS();

  const [newCat, setNewCat] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", category: "", price: "", image: "🍽️", inStock: true });

  const resetForm = () => {
    setForm({ name: "", category: "", price: "", image: "🍽️", inStock: true });
    setEditId(null);
  };

  const openEdit = (id: string) => {
    const item = menuItems.find((m) => m.id === id);
    if (!item) return;
    setForm({ name: item.name, category: item.category, price: item.price.toString(), image: item.image, inStock: item.inStock });
    setEditId(id);
    setMenuOpen(true);
  };

  const handleSave = () => {
    if (!form.name || !form.category || !form.price) {
      toast.error("Fill all fields");
      return;
    }
    if (editId) {
      updateMenuItem(editId, { name: form.name, category: form.category, price: Number(form.price), image: form.image, inStock: form.inStock });
      toast.success("Item updated");
    } else {
      addMenuItem({ name: form.name, category: form.category, price: Number(form.price), image: form.image, inStock: form.inStock });
      toast.success("Item added");
    }
    resetForm();
    setMenuOpen(false);
  };

  const fmt = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

  return (
    <div className="p-4 md:p-6">
      <h1 className="text-xl font-bold mb-4 text-foreground">Management</h1>
      <Tabs defaultValue="menu">
        <TabsList>
          <TabsTrigger value="menu">Menu Items</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="menu" className="mt-4">
          <div className="flex justify-end mb-3">
            <Dialog
              open={menuOpen}
              onOpenChange={(o) => {
                setMenuOpen(o);
                if (!o) resetForm();
              }}
            >
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="w-4 h-4 mr-1" /> Add Item
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editId ? "Edit" : "Add"} Menu Item</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <div>
                    <Label>Name</Label>
                    <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div>
                    <Label>Category</Label>
                    <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Price</Label>
                    <Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                  </div>
                  <div>
                    <Label>Emoji Icon</Label>
                    <Input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={form.inStock} onCheckedChange={(v) => setForm({ ...form, inStock: v })} />
                    <Label>In Stock</Label>
                  </div>
                  <Button className="w-full" onClick={handleSave}>
                    {editId ? "Update" : "Add"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="pos-card overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead></TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {menuItems.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="text-xl">{m.image}</TableCell>
                    <TableCell className="font-medium">{m.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{m.category}</Badge>
                    </TableCell>
                    <TableCell className="text-primary font-semibold">{fmt(m.price)}</TableCell>
                    <TableCell>
                      <Badge variant={m.inStock ? "default" : "destructive"}>{m.inStock ? "In Stock" : "Out"}</Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(m.id)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => {
                          deleteMenuItem(m.id);
                          toast.success("Deleted");
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="categories" className="mt-4">
          <div className="flex gap-2 mb-4 max-w-sm">
            <Input placeholder="New category name" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
            <Button
              onClick={() => {
                if (newCat.trim()) {
                  addCategory(newCat.trim());
                  setNewCat("");
                  toast.success("Category added");
                }
              }}
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <div key={c} className="pos-card px-4 py-2 flex items-center gap-2">
                <span className="font-medium text-foreground">{c}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6 text-destructive"
                  onClick={() => {
                    deleteCategory(c);
                    toast.success("Deleted");
                  }}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
