// Admin demo data layer (frontend only, persisted in localStorage).
// Every helper here maps to one future API endpoint — see Settings page notes.

import menWatches from "../data/menWatches";
import womenWatches from "../data/womenWatches";
import analogWatches from "../data/analogWatches";
import smartWatches from "../data/smartWatches";
import premiumWatches from "../data/premiumWatches";
import newArrivals from "../data/newArrivals";
import saleWatches from "../data/saleWatches";
import placeholderImage from "../assets/images/products/men/Men1.webp";
import { readProductOverrides } from "../utils/productOverrides";
import { readOrders } from "../utils/orders";

export const PLACEHOLDER_IMAGE = placeholderImage;

export const SOURCES = [
  { key: "men", label: "Men", category: "Men", color: "#3b6ea5", data: menWatches },
  { key: "women", label: "Women", category: "Women", color: "#b06a7a", data: womenWatches },
  { key: "analog", label: "Analog", category: "Analog", color: "#8a6424", data: analogWatches },
  { key: "smart", label: "Smart", category: "SmartWatches", color: "#2f5d8a", data: smartWatches },
  { key: "premium", label: "Premium", category: "Premium", color: "#1f6b58", data: premiumWatches },
  { key: "newArrivals", label: "New Arrivals", category: "NewArrivals", color: "#5b3e8e", data: newArrivals },
  { key: "sale", label: "Sale", category: "Sale", color: "#a8552e", data: saleWatches },
];

export const SOURCE_MAP = SOURCES.reduce((acc, src) => {
  acc[src.key] = src;
  return acc;
}, {});

/** Full catalog = built-in products (with admin edits applied) + custom products. */
export function buildCatalog() {
  const { edits, custom } = readProductOverrides();
  const rows = [];

  SOURCES.forEach((src) => {
    src.data.forEach((item, index) => {
      const uid = `${src.key}:${index}`;
      const edit = edits[uid] || {};
      rows.push({
        uid,
        source: src.key,
        sourceLabel: src.label,
        color: src.color,
        builtin: true,
        name: edit.name ?? item.name,
        brand: item.brand || "VELORA | ",
        category: edit.category ?? item.category ?? src.category,
        description: edit.description ?? item.description ?? "",
        price: Number(edit.price ?? item.price) || 0,
        image: edit.image ?? item.image,
        badge: edit.badge ?? item.badge ?? "",
        hidden: !!edit.hidden,
        edited: Object.keys(edit).some((k) => k !== "hidden" && edit[k] !== undefined),
      });
    });
  });

  custom.forEach((entry) => {
    const src = SOURCE_MAP[entry.source] || {};
    rows.push({
      uid: entry.uid,
      source: entry.source,
      sourceLabel: src.label || entry.source,
      color: src.color || "#8a6424",
      builtin: false,
      name: entry.name,
      brand: entry.brand || "VELORA | ",
      category: entry.category || src.category || "",
      description: entry.description || "",
      price: Number(entry.price) || 0,
      image: entry.image || placeholderImage,
      badge: entry.badge || "",
      hidden: false,
      edited: false,
    });
  });

  return rows;
}

export function getCatalogStats(catalog) {
  const visible = catalog.filter((p) => !p.hidden);
  const totalValue = visible.reduce((sum, p) => sum + p.price, 0);
  const average = visible.length ? totalValue / visible.length : 0;
  const hidden = catalog.length - visible.length;
  const custom = catalog.filter((p) => !p.builtin).length;
  return { total: catalog.length, visible: visible.length, hidden, custom, totalValue, average };
}

// ------------------------------------------------------------------ orders / customers
export function listCustomers() {
  const orders = readOrders();
  const map = new Map();

  const seed = [
    { name: "Aarav Sharma", email: "aarav.sharma@example.com", phone: "+91 98765 43210", city: "Bengaluru", joinedDaysAgo: 96 },
    { name: "Priya Nair", email: "priya.nair@example.com", phone: "+91 90123 45678", city: "Kochi", joinedDaysAgo: 61 },
    { name: "Rahul Verma", email: "rahul.verma@example.com", phone: "+91 99887 76655", city: "New Delhi", joinedDaysAgo: 132 },
    { name: "Sneha Iyer", email: "sneha.iyer@example.com", phone: "+91 97654 32109", city: "Chennai", joinedDaysAgo: 44 },
    { name: "Karthik Raman", email: "karthik.raman@example.com", phone: "+91 91234 56780", city: "Coimbatore", joinedDaysAgo: 77 },
    { name: "Meera Krishnan", email: "meera.krishnan@example.com", phone: "+91 95555 12345", city: "Hyderabad", joinedDaysAgo: 28 },
    { name: "Vikram Singh", email: "vikram.singh@example.com", phone: "+91 93333 44556", city: "Mumbai", joinedDaysAgo: 183 },
    { name: "Ananya Das", email: "ananya.das@example.com", phone: "+91 98888 22334", city: "Kolkata", joinedDaysAgo: 54 },
  ];

  const joined = (days) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString();
  };

  seed.forEach((c) => {
    map.set(c.name.toLowerCase(), {
      name: c.name,
      email: c.email,
      phone: c.phone,
      city: c.city,
      joined: joined(c.joinedDaysAgo),
      registered: false,
      orders: 0,
      spent: 0,
    });
  });

  // Orders placed from the storefront (including guests).
  orders.forEach((order) => {
    const key = String(order.customer || "Guest").toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        name: order.customer || "Guest",
        email: order.email || "—",
        phone: order.phone || "—",
        city: order.city || "—",
        joined: order.date,
        registered: false,
        orders: 0,
        spent: 0,
      });
    }
    const entry = map.get(key);
    if (!entry.email || entry.email === "—") entry.email = order.email || "—";
    if ((!entry.phone || entry.phone === "—") && order.phone) entry.phone = order.phone;
    if ((!entry.city || entry.city === "—") && order.city) entry.city = order.city;
    entry.orders += 1;
    if (order.status !== "Cancelled") entry.spent += Number(order.total) || 0;
  });

  // Accounts registered from the storefront Auth page.
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith("velora-user:")) continue;
      const username = key.slice("velora-user:".length);
      const lookup = username.toLowerCase();
      if (map.has(lookup)) {
        map.get(lookup).registered = true;
      } else {
        map.set(lookup, {
          name: username,
          email: "—",
          phone: "—",
          city: "—",
          joined: new Date().toISOString(),
          registered: true,
          orders: 0,
          spent: 0,
        });
      }
    }
  } catch {
    // ignore storage access issues
  }

  return Array.from(map.values()).sort((a, b) => b.spent - a.spent);
}

// ------------------------------------------------------------------ settings
export const SETTINGS_KEY = "velora.admin.settings.v1";

export const DEFAULT_SETTINGS = {
  storeName: "VELORA",
  tagline: "Timeless by Design",
  supportEmail: "care@velora.example",
  supportPhone: "+91 90000 00000",
  currency: "₹",
  taxRate: 6,
  announcement: "Complimentary shipping on every order.",
  adminUser: "admin",
  adminPass: "velora123",
};

export function readAdminSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    if (raw && typeof raw === "object") return { ...DEFAULT_SETTINGS, ...raw };
  } catch {
    // ignore
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveAdminSettings(patch) {
  const next = { ...readAdminSettings(), ...patch };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  return next;
}

// ------------------------------------------------------------------ admin session
export const SESSION_KEY = "velora.admin.session.v1";

export function getSession() {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    return raw && raw.user ? raw : null;
  } catch {
    return null;
  }
}

export function loginAdmin(username, password) {
  const settings = readAdminSettings();
  if (!username || !password) return { ok: false, error: "Enter your username and password." };
  if (username.trim() !== settings.adminUser || password !== settings.adminPass) {
    return { ok: false, error: "Invalid credentials. Try admin / velora123." };
  }
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ user: settings.adminUser, at: new Date().toISOString() })
  );
  window.dispatchEvent(new Event("veloraAdminAuth"));
  return { ok: true };
}

export function logoutAdmin() {
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event("veloraAdminAuth"));
}

// ------------------------------------------------------------------ formatting
export function formatINR(value, withDecimals = false) {
  const num = Number(value) || 0;
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: withDecimals ? 2 : 0,
    maximumFractionDigits: withDecimals ? 2 : 0,
  })}`;
}

export function formatCompactINR(value) {
  const num = Number(value) || 0;
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
  return `₹${num.toFixed(0)}`;
}

export function formatDate(value, withTime = false) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const opts = { day: "2-digit", month: "short", year: "numeric" };
  if (withTime) {
    opts.hour = "2-digit";
    opts.minute = "2-digit";
  }
  return d.toLocaleDateString("en-IN", opts);
}

export function initials(name) {
  return String(name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}
