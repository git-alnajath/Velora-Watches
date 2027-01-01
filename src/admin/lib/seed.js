// Demo data for every tenant. Each tenant's data lives under its own tenant keys,
// so seeding, resetting or querying one tenant never touches another.

import { tenantKey, STOREFRONT_TENANT_ID } from "../../utils/tenantKeys";
import { getTenant, readTenants } from "./tenants";
import { TEMPLATE_MAP, cloneTemplate } from "./templates";
import { WATCH_TYPE_ID } from "./builtin";
import { readProductOverrides } from "../../utils/productOverrides";
import demoImages from "./demoImages";

const daysAgo = (days, hour = 11, minute = 20) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

const joinedDaysAgo = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
};

const makeOrder = ({ id, customer, email, phone, city, address, items, status, payment, days, hour, minute, shipping = 149 }) => {
  const subtotal = items.reduce((sum, item) => sum + item.qty * item.price, 0);
  return {
    id,
    customer,
    email,
    phone,
    city,
    address,
    items,
    total: subtotal + shipping,
    status,
    payment,
    date: daysAgo(days, hour ?? 11, minute ?? 20),
  };
};

export function watchSystemType(tenantId = STOREFRONT_TENANT_ID) {
  return {
    id: WATCH_TYPE_ID,
    tenantId,
    name: "Watches",
    description: "Timepieces sold per piece with dial, strap and movement attributes.",
    color: "#8a6424",
    unitFamily: "count",
    baseUnit: "piece",
    variantMode: "simple",
    attributes: [
      {
        id: "a_dial",
        label: "Dial colour",
        inputType: "select",
        options: ["Black", "White", "Blue", "Green", "Gold", "Silver", "Rose Gold"],
        required: false,
      },
      {
        id: "a_strap",
        label: "Strap material",
        inputType: "select",
        options: ["Leather", "Stainless Steel", "Silicone", "Metal", "Fabric"],
        required: false,
      },
      {
        id: "a_movement",
        label: "Movement",
        inputType: "select",
        options: ["Quartz", "Automatic", "Smart"],
        required: false,
      },
    ],
    unitOptions: [],
    sizeChart: null,
    isSystem: true,
    templateKey: "watches",
    createdAt: "2025-01-12T09:00:00.000Z",
  };
}

export function buildDefaultSettings(tenant) {
  return {
    storeName: tenant?.name || "Store",
    tagline: tenant?.tagline || "",
    supportEmail: tenant?.email || "",
    supportPhone: tenant?.phone || "",
    currency: "₹",
    taxRate: 6,
    announcement: "",
  };
}

// ------------------------------------------------------------------ demo seeds
const auraProducts = [
  {
    uid: "aur-p1",
    typeId: "ty_aura_apparel",
    name: "Olive Wrap Midi Dress",
    description: "Fluid wrap dress in soft olive crepe with a self-tie waist and side slit.",
    image: demoImages.dressOlive,
    badge: "Bestseller",
    price: 2299,
    stock: null,
    unitFamily: "count",
    unit: "piece",
    variantMode: "size",
    variants: [
      { id: "v_xs", label: "XS", price: 2299, stock: 4 },
      { id: "v_s", label: "S", price: 2399, stock: 8 },
      { id: "v_m", label: "M", price: 2499, stock: 10 },
      { id: "v_l", label: "L", price: 2599, stock: 6 },
      { id: "v_xl", label: "XL", price: 2699, stock: 3 },
    ],
    attributes: { a_fabric: "Rayon", a_pattern: "Solid", a_occasion: "Work" },
    hidden: false,
  },
  {
    uid: "aur-p2",
    typeId: "ty_aura_apparel",
    name: "Festive Block Print Kurta Set",
    description: "Hand block printed kurta with palazzo and a contrast dupatta in terracotta red.",
    image: demoImages.kurtaFestive,
    badge: "Festive",
    price: 3199,
    stock: null,
    unitFamily: "count",
    unit: "piece",
    variantMode: "size",
    variants: [
      { id: "v_xs", label: "XS", price: 3199, stock: 3 },
      { id: "v_s", label: "S", price: 3299, stock: 6 },
      { id: "v_m", label: "M", price: 3399, stock: 9 },
      { id: "v_l", label: "L", price: 3499, stock: 5 },
      { id: "v_xl", label: "XL", price: 3599, stock: 2 },
    ],
    attributes: { a_fabric: "Cotton", a_pattern: "Block Print", a_occasion: "Festive" },
    hidden: false,
  },
  {
    uid: "aur-p3",
    typeId: "ty_aura_apparel",
    name: "Everyday Linen Polo",
    description: "Breathable sage linen polo with a relaxed collar, cut for daily wear.",
    image: demoImages.polo,
    badge: "New",
    price: 1199,
    stock: null,
    unitFamily: "count",
    unit: "piece",
    variantMode: "size",
    variants: [
      { id: "v_s", label: "S", price: 1199, stock: 12 },
      { id: "v_m", label: "M", price: 1299, stock: 18 },
      { id: "v_l", label: "L", price: 1399, stock: 10 },
      { id: "v_xl", label: "XL", price: 1499, stock: 6 },
    ],
    attributes: { a_fabric: "Linen", a_pattern: "Solid", a_occasion: "Everyday" },
    hidden: false,
  },
];

const nilaProducts = [
  {
    uid: "nil-p1",
    typeId: "ty_nila_grocery",
    name: "Sonamasuri Basmati Rice",
    description: "Aged long-grain rice milled in small batches; sold in weight packs from 500 g to 10 kg.",
    image: demoImages.basmatiRice,
    badge: "Bestseller",
    price: 95,
    stock: null,
    unitFamily: "weight",
    unit: "g",
    variantMode: "unit",
    variants: [
      { id: "uo_500g", label: "500 g", qty: 500, price: 95, stock: 40 },
      { id: "uo_1kg", label: "1 kg", qty: 1000, price: 180, stock: 60 },
      { id: "uo_5kg", label: "5 kg", qty: 5000, price: 840, stock: 18 },
      { id: "uo_10kg", label: "10 kg", qty: 10000, price: 1620, stock: 8 },
    ],
    attributes: { a_brand: "Nila Farms", a_shelf: "12 months" },
    hidden: false,
  },
  {
    uid: "nil-p2",
    typeId: "ty_nila_grocery",
    name: "Organic Turmeric Powder",
    description: "Sun-dried Erode turmeric, stone-ground without added colour.",
    image: demoImages.turmeric,
    badge: "Organic",
    price: 60,
    stock: null,
    unitFamily: "weight",
    unit: "g",
    variantMode: "unit",
    variants: [
      { id: "uo_100g", label: "100 g", qty: 100, price: 60, stock: 50 },
      { id: "uo_250g", label: "250 g", qty: 250, price: 140, stock: 35 },
      { id: "uo_500g", label: "500 g", qty: 500, price: 265, stock: 22 },
      { id: "uo_1kg", label: "1 kg", qty: 1000, price: 510, stock: 10 },
    ],
    attributes: { a_brand: "Nila Farms", a_shelf: "18 months" },
    hidden: false,
  },
];

const weaveProducts = [
  {
    uid: "wve-p1",
    typeId: "ty_weave_fabrics",
    name: "Indigo Handloom Cotton Fabric",
    description: "Yarn-dyed indigo cotton woven on pit looms; sold in metre cuts.",
    image: demoImages.fabricIndigo,
    badge: "Handloom",
    price: 420,
    stock: null,
    unitFamily: "length",
    unit: "metre",
    variantMode: "unit",
    variants: [
      { id: "uo_1m", label: "1 metre", qty: 1, price: 420, stock: 30 },
      { id: "uo_2m", label: "2 metres", qty: 2, price: 800, stock: 20 },
      { id: "uo_5m", label: "5 metres", qty: 5, price: 1900, stock: 10 },
      { id: "uo_10m", label: "10 metres", qty: 10, price: 3600, stock: 5 },
    ],
    attributes: { a_fabric: "Handloom cotton", a_width: 44, a_colour: "Indigo" },
    hidden: false,
  },
];

export const DEMO_SEEDS = {
  t_velora: {
    types: () => [
      watchSystemType(STOREFRONT_TENANT_ID),
      cloneTemplate(TEMPLATE_MAP.apparel, STOREFRONT_TENANT_ID, {
        id: "ty_velora_apparel",
        name: "Apparel & Accessories",
        description: "Dresses and clothing with a size chart and per-size pricing.",
      }),
    ],
    customers: [
      { name: "Aarav Sharma", email: "aarav.sharma@example.com", phone: "+91 98765 43210", city: "Bengaluru", joinedDaysAgo: 96 },
      { name: "Priya Nair", email: "priya.nair@example.com", phone: "+91 90123 45678", city: "Kochi", joinedDaysAgo: 61 },
      { name: "Rahul Verma", email: "rahul.verma@example.com", phone: "+91 99887 76655", city: "New Delhi", joinedDaysAgo: 132 },
      { name: "Sneha Iyer", email: "sneha.iyer@example.com", phone: "+91 97654 32109", city: "Chennai", joinedDaysAgo: 44 },
      { name: "Karthik Raman", email: "karthik.raman@example.com", phone: "+91 91234 56780", city: "Coimbatore", joinedDaysAgo: 77 },
      { name: "Meera Krishnan", email: "meera.krishnan@example.com", phone: "+91 95555 12345", city: "Hyderabad", joinedDaysAgo: 28 },
      { name: "Vikram Singh", email: "vikram.singh@example.com", phone: "+91 93333 44556", city: "Mumbai", joinedDaysAgo: 183 },
      { name: "Ananya Das", email: "ananya.das@example.com", phone: "+91 98888 22334", city: "Kolkata", joinedDaysAgo: 54 },
    ],
  },
  t_aura: {
    types: () => [
      cloneTemplate(TEMPLATE_MAP.apparel, "t_aura", {
        id: "ty_aura_apparel",
        name: "Dresses & Apparel",
      }),
    ],
    products: auraProducts,
    orders: [
      makeOrder({
        id: "AUR-2044", customer: "Priya Menon", email: "priya.menon@example.com", phone: "+91 90001 22002",
        city: "Kochi", address: "14, Panampilly Nagar, Kochi, Kerala 682036",
        items: [{ name: "Olive Wrap Midi Dress", variant: "M", qty: 1, price: 2499 }],
        status: "Processing", payment: "UPI", days: 0, hour: 10, minute: 12,
      }),
      makeOrder({
        id: "AUR-2043", customer: "Anitha Rao", email: "anitha.rao@example.com", phone: "+91 90001 22001",
        city: "Bengaluru", address: "27, 5th Cross, Indiranagar, Bengaluru, Karnataka 560038",
        items: [
          { name: "Festive Block Print Kurta Set", variant: "L", qty: 1, price: 3499 },
          { name: "Everyday Linen Polo", variant: "M", qty: 2, price: 1299 },
        ],
        status: "Shipped", payment: "Card", days: 2, hour: 16, minute: 30,
      }),
      makeOrder({
        id: "AUR-2042", customer: "Lakshmi Priya", email: "lakshmi.priya@example.com", phone: "+91 90001 22003",
        city: "Chennai", address: "9, Besant Nagar Beach Road, Chennai, Tamil Nadu 600090",
        items: [{ name: "Olive Wrap Midi Dress", variant: "S", qty: 2, price: 2399 }],
        status: "Delivered", payment: "UPI", days: 5, hour: 13, minute: 5,
      }),
      makeOrder({
        id: "AUR-2041", customer: "Deepa Iyer", email: "deepa.iyer@example.com", phone: "+91 90001 22004",
        city: "Hyderabad", address: "4-2-18, Madhapur, Hyderabad, Telangana 500081",
        items: [{ name: "Everyday Linen Polo", variant: "M", qty: 1, price: 1299 }],
        status: "Delivered", payment: "Cash on Delivery", days: 9, hour: 18, minute: 45,
      }),
    ],
    customers: [
      { name: "Anitha Rao", email: "anitha.rao@example.com", phone: "+91 90001 22001", city: "Bengaluru", joinedDaysAgo: 74 },
      { name: "Priya Menon", email: "priya.menon@example.com", phone: "+91 90001 22002", city: "Kochi", joinedDaysAgo: 36 },
      { name: "Lakshmi Priya", email: "lakshmi.priya@example.com", phone: "+91 90001 22003", city: "Chennai", joinedDaysAgo: 52 },
      { name: "Deepa Iyer", email: "deepa.iyer@example.com", phone: "+91 90001 22004", city: "Hyderabad", joinedDaysAgo: 21 },
    ],
    settings: { announcement: "Free shipping on orders above ₹2,999." },
  },
  t_nila: {
    types: () => [
      cloneTemplate(TEMPLATE_MAP.grocery, "t_nila", {
        id: "ty_nila_grocery",
        name: "Grocery & Staples",
      }),
    ],
    products: nilaProducts,
    orders: [
      makeOrder({
        id: "NIL-3103", customer: "Suresh Kumar", email: "suresh.kumar@example.com", phone: "+91 90002 33001",
        city: "Coimbatore", address: "18, RS Puram, Coimbatore, Tamil Nadu 641002",
        items: [
          { name: "Sonamasuri Basmati Rice", variant: "5 kg", qty: 1, price: 840 },
          { name: "Organic Turmeric Powder", variant: "250 g", qty: 1, price: 140 },
        ],
        status: "Processing", payment: "UPI", days: 0, hour: 9, minute: 40, shipping: 60,
      }),
      makeOrder({
        id: "NIL-3102", customer: "Revathi S", email: "revathi.s@example.com", phone: "+91 90002 33002",
        city: "Madurai", address: "5, Anna Nagar, Madurai, Tamil Nadu 625020",
        items: [{ name: "Organic Turmeric Powder", variant: "1 kg", qty: 2, price: 510 }],
        status: "Shipped", payment: "Cash on Delivery", days: 3, hour: 14, minute: 15, shipping: 60,
      }),
      makeOrder({
        id: "NIL-3101", customer: "Mani Kandan", email: "mani.kandan@example.com", phone: "+91 90002 33003",
        city: "Erode", address: "72, Perundurai Road, Erode, Tamil Nadu 638011",
        items: [{ name: "Sonamasuri Basmati Rice", variant: "10 kg", qty: 1, price: 1620 }],
        status: "Delivered", payment: "UPI", days: 8, hour: 11, minute: 25, shipping: 60,
      }),
    ],
    customers: [
      { name: "Suresh Kumar", email: "suresh.kumar@example.com", phone: "+91 90002 33001", city: "Coimbatore", joinedDaysAgo: 68 },
      { name: "Revathi S", email: "revathi.s@example.com", phone: "+91 90002 33002", city: "Madurai", joinedDaysAgo: 29 },
      { name: "Mani Kandan", email: "mani.kandan@example.com", phone: "+91 90002 33003", city: "Erode", joinedDaysAgo: 47 },
    ],
    settings: { announcement: "Fresh stock every Monday · delivery within 2 days." },
  },
  t_weave: {
    types: () => [
      cloneTemplate(TEMPLATE_MAP.fabrics, "t_weave", {
        id: "ty_weave_fabrics",
        name: "Fabrics & Textiles",
      }),
    ],
    products: weaveProducts,
    orders: [
      makeOrder({
        id: "WVE-5002", customer: "Meenakshi S", email: "meenakshi.s@example.com", phone: "+91 90003 44001",
        city: "Kanchipuram", address: "31, Gandhi Road, Kanchipuram, Tamil Nadu 631502",
        items: [{ name: "Indigo Handloom Cotton Fabric", variant: "5 metres", qty: 1, price: 1900 }],
        status: "Processing", payment: "UPI", days: 1, hour: 12, minute: 10, shipping: 80,
      }),
      makeOrder({
        id: "WVE-5001", customer: "Farida Begum", email: "farida.begum@example.com", phone: "+91 90003 44002",
        city: "Hyderabad", address: "6-3-249, Banjara Hills, Hyderabad, Telangana 500034",
        items: [{ name: "Indigo Handloom Cotton Fabric", variant: "2 metres", qty: 1, price: 800 }],
        status: "Delivered", payment: "Card", days: 6, hour: 17, minute: 35, shipping: 80,
      }),
    ],
    customers: [
      { name: "Meenakshi S", email: "meenakshi.s@example.com", phone: "+91 90003 44001", city: "Kanchipuram", joinedDaysAgo: 41 },
      { name: "Farida Begum", email: "farida.begum@example.com", phone: "+91 90003 44002", city: "Hyderabad", joinedDaysAgo: 22 },
      { name: "Ritu Agarwal", email: "ritu.agarwal@example.com", phone: "+91 90003 44003", city: "Jaipur", joinedDaysAgo: 57 },
    ],
    settings: { announcement: "Minimum cut 1 metre · dispatch in 24 hours." },
  },
};

// ------------------------------------------------------------------ seeding helpers
export function writeTenantSettingsSeed(tenantId, tenant, extra = {}) {
  const settings = { ...buildDefaultSettings(tenant), ...extra };
  try {
    localStorage.setItem(tenantKey(tenantId, "settings"), JSON.stringify(settings));
  } catch {
    // ignore storage issues
  }
  return settings;
}

/** Create a clean workspace for a brand-new tenant from the templates chosen at signup. */
export function initTenantData(tenantId, templateKeys = [], tenantRecord = null) {
  const tenant = tenantRecord || getTenant(tenantId);
  const types = (templateKeys || [])
    .map((key) => TEMPLATE_MAP[key])
    .filter(Boolean)
    .map((tpl, index) =>
      cloneTemplate(tpl, tenantId, {
        id: `ty_${tenantId.slice(2)}_${tpl.key}_${index}`,
      })
    );
  try {
    localStorage.setItem(tenantKey(tenantId, "types"), JSON.stringify(types));
    localStorage.setItem(tenantKey(tenantId, "products"), JSON.stringify({ edits: {}, custom: [] }));
    localStorage.setItem(tenantKey(tenantId, "orders"), JSON.stringify([]));
    localStorage.removeItem(tenantKey(tenantId, "customers"));
  } catch {
    // ignore storage issues
  }
  writeTenantSettingsSeed(tenantId, tenant || { name: tenantId }, {});
  return types;
}

export function ensureTenantSeed(tenantId) {
  if (!tenantId) return;
  let tenant = null;
  try {
    tenant = getTenant(tenantId);
  } catch {
    tenant = null;
  }
  if (!tenant) return;

  let hasTypes = true;
  try {
    hasTypes = localStorage.getItem(tenantKey(tenantId, "types")) != null;
  } catch {
    return;
  }

  if (hasTypes) {
    // Settings can be missing if storage was partially cleared — restore defaults quietly.
    try {
      if (localStorage.getItem(tenantKey(tenantId, "settings")) == null) {
        writeTenantSettingsSeed(tenantId, tenant, DEMO_SEEDS[tenantId]?.settings || {});
      }
    } catch {
      // ignore
    }
    return;
  }

  const demo = DEMO_SEEDS[tenantId];
  if (!demo) {
    initTenantData(tenantId, tenant.templateKeys || [], tenant);
    return;
  }

  try {
    localStorage.setItem(tenantKey(tenantId, "types"), JSON.stringify(demo.types()));
    const products =
      tenantId === STOREFRONT_TENANT_ID
        ? readProductOverrides()
        : { edits: {}, custom: demo.products || [] };
    localStorage.setItem(tenantKey(tenantId, "products"), JSON.stringify(products));
    if (tenantId !== STOREFRONT_TENANT_ID) {
      localStorage.setItem(tenantKey(tenantId, "orders"), JSON.stringify(demo.orders || []));
    }
  } catch {
    // ignore storage issues
  }
  writeTenantSettingsSeed(tenantId, tenant, demo.settings || {});
}

export function ensureAllSeeds() {
  try {
    readTenants().forEach((tenant) => ensureTenantSeed(tenant.id));
  } catch {
    // ignore storage issues
  }
}

export function demoCustomersFor(tenantId) {
  const seeds = DEMO_SEEDS[tenantId]?.customers || [];
  return seeds.map((c) => ({
    name: c.name,
    email: c.email,
    phone: c.phone,
    city: c.city,
    joined: joinedDaysAgo(c.joinedDaysAgo),
  }));
}
