"use client";

import React, { createContext, useContext, useState, ReactNode, useCallback } from "react";

export type PaymentMethod = "CASH" | "CREDIT_CARD";
export type OrderType = "DINE_IN" | "TAKE_AWAY";
export type OrderStatus = "PENDING" | "COMPLETED";

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  inStock: boolean;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  orderType: OrderType;
  status: OrderStatus;
  paymentMethod?: PaymentMethod;
  customerName?: string;
  tableNumber?: string;
  createdAt: Date;
  completedAt?: Date;
}

interface POSContextType {
  // Auth
  isLoggedIn: boolean;
  login: (username: string, password: string) => boolean;
  logout: () => void;

  // Menu
  menuItems: MenuItem[];
  categories: string[];
  addMenuItem: (item: Omit<MenuItem, "id">) => void;
  updateMenuItem: (id: string, data: Partial<MenuItem>) => void;
  deleteMenuItem: (id: string) => void;
  addCategory: (name: string) => void;
  deleteCategory: (name: string) => void;

  // Cart
  cart: CartItem[];
  addToCart: (item: MenuItem) => void;
  removeFromCart: (menuItemId: string) => void;
  updateCartQuantity: (menuItemId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;

  // Orders
  orders: Order[];
  createOrder: (orderType: OrderType, customerName?: string, tableNumber?: string) => string | null;
  completeOrder: (orderId: string, method: PaymentMethod) => void;
  editOrder: (orderId: string) => void;
  editingOrderId: string | null;
  updatePendingOrder: () => void;
}

const POSContext = createContext<POSContextType | null>(null);

const defaultMenuItems: MenuItem[] = [
  { id: "1", name: "Nasi Goreng", category: "Makanan", price: 25000, image: "🍛", inStock: true },
  { id: "2", name: "Mie Goreng", category: "Makanan", price: 22000, image: "🍜", inStock: true },
  { id: "3", name: "Ayam Bakar", category: "Makanan", price: 35000, image: "🍗", inStock: true },
  { id: "4", name: "Sate Ayam", category: "Makanan", price: 30000, image: "🍢", inStock: true },
  { id: "5", name: "Es Teh", category: "Minuman", price: 8000, image: "🧊", inStock: true },
  { id: "6", name: "Es Jeruk", category: "Minuman", price: 10000, image: "🍊", inStock: true },
  { id: "7", name: "Kopi", category: "Minuman", price: 12000, image: "☕", inStock: true },
  { id: "8", name: "Jus Alpukat", category: "Minuman", price: 15000, image: "🥑", inStock: true },
  { id: "9", name: "Pisang Goreng", category: "Snack", price: 10000, image: "🍌", inStock: true },
  { id: "10", name: "Tahu Crispy", category: "Snack", price: 8000, image: "🧈", inStock: true },
];

const defaultCategories = ["Makanan", "Minuman", "Snack"];

let orderCounter = 0;
function generateOrderId(): string {
  orderCounter++;
  return `ORD-${String(orderCounter).padStart(4, "0")}`;
}

export function POSProvider({ children }: { children: ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(defaultMenuItems);
  const [categories, setCategories] = useState<string[]>(defaultCategories);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);

  const login = useCallback((username: string, password: string): boolean => {
    if (username === "admin" && password === "admin123") {
      setIsLoggedIn(true);
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    setIsLoggedIn(false);
    setCart([]);
    setEditingOrderId(null);
  }, []);

  // Menu management
  const addMenuItem = useCallback((item: Omit<MenuItem, "id">) => {
    const id = Date.now().toString();
    setMenuItems((prev) => [...prev, { ...item, id }]);
  }, []);

  const updateMenuItem = useCallback((id: string, data: Partial<MenuItem>) => {
    setMenuItems((prev) => prev.map((m) => (m.id === id ? { ...m, ...data } : m)));
  }, []);

  const deleteMenuItem = useCallback((id: string) => {
    setMenuItems((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const addCategory = useCallback((name: string) => {
    setCategories((prev) => (prev.includes(name) ? prev : [...prev, name]));
  }, []);

  const deleteCategory = useCallback((name: string) => {
    setCategories((prev) => prev.filter((c) => c !== name));
  }, []);

  // Cart
  const addToCart = useCallback((item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItem.id === item.id);
      if (existing) {
        return prev.map((c) => (c.menuItem.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { menuItem: item, quantity: 1 }];
    });
  }, []);

  const removeFromCart = useCallback((menuItemId: string) => {
    setCart((prev) => prev.filter((c) => c.menuItem.id !== menuItemId));
  }, []);

  const updateCartQuantity = useCallback((menuItemId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((c) => c.menuItem.id !== menuItemId));
    } else {
      setCart((prev) => prev.map((c) => (c.menuItem.id === menuItemId ? { ...c, quantity } : c)));
    }
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setEditingOrderId(null);
  }, []);

  const cartTotal = cart.reduce((sum, c) => sum + c.menuItem.price * c.quantity, 0);

  // Orders
  const createOrder = useCallback(
    (orderType: OrderType, customerName?: string, tableNumber?: string): string | null => {
      if (cart.length === 0) return null;
      const id = generateOrderId();
      const order: Order = {
        id,
        items: [...cart],
        total: cart.reduce((sum, c) => sum + c.menuItem.price * c.quantity, 0),
        orderType,
        status: "PENDING",
        customerName,
        tableNumber,
        createdAt: new Date(),
      };
      setOrders((prev) => [...prev, order]);
      setCart([]);
      setEditingOrderId(null);
      return id;
    },
    [cart],
  );

  const completeOrder = useCallback((orderId: string, method: PaymentMethod) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: "COMPLETED" as const, paymentMethod: method, completedAt: new Date() } : o)));
  }, []);

  const editOrder = useCallback(
    (orderId: string) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;
      setCart(order.items.map((i) => ({ ...i })));
      setEditingOrderId(orderId);
    },
    [orders],
  );

  const updatePendingOrder = useCallback(() => {
    if (!editingOrderId) return;
    setOrders((prev) => prev.map((o) => (o.id === editingOrderId ? { ...o, items: [...cart], total: cart.reduce((sum, c) => sum + c.menuItem.price * c.quantity, 0) } : o)));
    setCart([]);
    setEditingOrderId(null);
  }, [editingOrderId, cart]);

  return (
    <POSContext.Provider
      value={{
        isLoggedIn,
        login,
        logout,
        menuItems,
        categories,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        addCategory,
        deleteCategory,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        cartTotal,
        orders,
        createOrder,
        completeOrder,
        editOrder,
        editingOrderId,
        updatePendingOrder,
      }}
    >
      {children}
    </POSContext.Provider>
  );
}

export function usePOS() {
  const context = useContext(POSContext);
  if (!context) {
    throw new Error("usePOS must be used within a POSProvider");
  }
  return context;
}
