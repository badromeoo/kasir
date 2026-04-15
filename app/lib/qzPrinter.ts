"use client";

import type { Order } from "@/context/POSContext";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let qzInstance: any = null;

async function getQZ() {
  if (qzInstance) return qzInstance;
  // Dynamic import to avoid SSR errors
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore – qz-tray has no type declarations
  const mod = await import("qz-tray");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  qzInstance = (mod as any).default ?? mod;
  return qzInstance;
}

/**
 * Connect to QZ Tray local WebSocket.
 * QZ Tray must be running on the same machine as the browser.
 * On first connect, QZ Tray will show a permission dialog – user must click Allow.
 */
export async function connectQZTray(): Promise<void> {
  const qz = await getQZ();
  if (qz.websocket.isActive()) return;

  // Unsigned connection – QZ Tray will prompt user to allow
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  qz.security.setCertificatePromise((_resolve: any, reject: any) => {
    reject("No certificate – using unsigned"); // triggers QZ Tray permission prompt
  });
  // QZ API expects signatureFactory(toSign) => (resolve, reject) => void
  // For unsigned/local usage, resolve empty signature.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  qz.security.setSignaturePromise((_toSign: any) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (resolve: any) => resolve("");
  });

  await qz.websocket.connect({ retries: 2, delay: 1 });
}

export async function disconnectQZTray(): Promise<void> {
  const qz = await getQZ();
  if (qz.websocket.isActive()) await qz.websocket.disconnect();
}

export async function isQZTrayConnected(): Promise<boolean> {
  try {
    const qz = await getQZ();
    return qz.websocket.isActive();
  } catch {
    return false;
  }
}

/**
 * Returns list of printers known to QZ Tray.
 * Connects first if not yet connected.
 */
export async function getQZPrinters(): Promise<string[]> {
  await connectQZTray();
  const qz = await getQZ();
  const result = await qz.printers.find();
  if (Array.isArray(result)) return result as string[];
  if (typeof result === "string") return [result];
  return [];
}

// ─── Receipt Formatting ──────────────────────────────────────────────────────

const RECEIPT_WIDTH = 32; // 32 chars = 58mm | use 48 for 80mm

function center(text: string): string {
  const spaces = Math.max(0, Math.floor((RECEIPT_WIDTH - text.length) / 2));
  return " ".repeat(spaces) + text;
}

function padLine(left: string, right: string): string {
  const gap = RECEIPT_WIDTH - left.length - right.length;
  if (gap >= 1) return left + " ".repeat(gap) + right;
  const maxLeft = Math.max(4, RECEIPT_WIDTH - right.length - 1);
  return left.slice(0, maxLeft) + " " + right;
}

function formatCurrency(value: number): string {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

function buildReceiptText(order: Order): string {
  const divider = "-".repeat(RECEIPT_WIDTH);
  const lines: string[] = [];

  lines.push(center("QuickPOS"));
  lines.push(center("Struk Pembelian"));
  lines.push(divider);
  lines.push(`Order  : ${order.id}`);
  lines.push(`Tipe   : ${order.orderType === "DINE_IN" ? "Dine In" : "Take Away"}`);
  lines.push(`Waktu  : ${new Date(order.createdAt).toLocaleString("id-ID")}`);
  if (order.customerName) lines.push(`Nama   : ${order.customerName}`);
  if (order.tableNumber) lines.push(`Meja   : ${order.tableNumber}`);
  lines.push(divider);

  for (const item of order.items) {
    const itemTotal = item.menuItem.price * item.quantity;
    lines.push(item.menuItem.name);
    lines.push(padLine(`  ${item.quantity} x ${formatCurrency(item.menuItem.price)}`, formatCurrency(itemTotal)));
  }

  lines.push(divider);
  lines.push(padLine("TOTAL", formatCurrency(order.total)));
  if (order.paymentMethod) {
    lines.push(padLine("Bayar", order.paymentMethod === "CASH" ? "Cash" : "Credit Card"));
  }
  lines.push(divider);
  lines.push(center("Terima kasih!"));
  // Feed and cut
  lines.push("\n\n\n");

  return lines.join("\n");
}

function buildReceiptHtml(order: Order): string {
  const createdAt = new Date(order.createdAt).toLocaleString("id-ID");
  const itemsHtml = order.items
    .map((item) => {
      const total = formatCurrency(item.menuItem.price * item.quantity);
      return `<tr><td>${item.menuItem.name} x${item.quantity}</td><td style="text-align:right">${total}</td></tr>`;
    })
    .join("");

  return `
  <div style="font-family: 'Courier New', monospace; width: 280px; font-size: 12px; color: #000;">
    <div style="text-align:center; font-weight:bold;">QuickPOS</div>
    <div style="text-align:center; margin-bottom:6px;">Struk Pembelian</div>
    <div style="border-top:1px dashed #000; margin:6px 0;"></div>
    <div>Order: ${order.id}</div>
    <div>Tipe: ${order.orderType === "DINE_IN" ? "Dine In" : "Take Away"}</div>
    <div>Waktu: ${createdAt}</div>
    ${order.customerName ? `<div>Nama: ${order.customerName}</div>` : ""}
    ${order.tableNumber ? `<div>Meja: ${order.tableNumber}</div>` : ""}
    <div style="border-top:1px dashed #000; margin:6px 0;"></div>
    <table style="width:100%; border-collapse:collapse;">${itemsHtml}</table>
    <div style="border-top:1px dashed #000; margin:6px 0;"></div>
    <div style="display:flex; justify-content:space-between; font-weight:bold;">
      <span>TOTAL</span><span>${formatCurrency(order.total)}</span>
    </div>
    <div style="text-align:center; margin-top:8px;">Terima kasih!</div>
  </div>`;
}

function isLikelyThermalPrinter(printerName: string): boolean {
  const n = printerName.toLowerCase();
  return ["thermal", "pos", "tm-", "xp-", "58mm", "80mm", "esc", "receipt"].some((k) => n.includes(k));
}

/**
 * Print a receipt to the given printer via QZ Tray.
 * Sends plain-text ESC/POS with paper-cut command at the end.
 */
export async function printReceiptViaQZ(printerName: string, order: Order): Promise<void> {
  await connectQZTray();
  const qz = await getQZ();

  const config = qz.configs.create(printerName);
  if (isLikelyThermalPrinter(printerName)) {
    const text = buildReceiptText(order);
    // ESC @ = initialize printer, text, then GS V A 0 = full paper cut
    const payload = "\x1b\x40" + text + "\x1d\x56\x41\x00";

    // Convert to base64 so binary ESC/POS bytes are not mangled by encoding
    const bytes = new Uint8Array(payload.length);
    for (let i = 0; i < payload.length; i++) bytes[i] = payload.charCodeAt(i) & 0xff;
    let binary = "";
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    const base64 = btoa(binary);

    await qz.print(config, [{ type: "raw", format: "base64", data: base64 }]);
    return;
  }

  // Non-thermal printers (e.g. office/inkjet/laser) should use pixel/html mode.
  const html = buildReceiptHtml(order);
  await qz.print(config, [{ type: "pixel", format: "html", flavor: "plain", data: html }]);
}
