// Orders for the Velora storefront tenant (t_velora), shared by checkout (CartItems)
// and the admin console. Other tenants keep their orders in their own tenant keys.
// Replace with real API calls when the backend is added.

import { STOREFRONT_TENANT_ID, tenantKey } from "./tenantKeys";

export const ORDERS_KEY = tenantKey(STOREFRONT_TENANT_ID, "orders");
const LEGACY_KEY = "velora.admin.orders.v1";

const daysAgo = (days, hour = 11, minute = 20) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

const seedOrders = () => [
  {
    id: "VEL-1048",
    customer: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    phone: "+91 98765 43210",
    city: "Bengaluru",
    address: "42, Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038",
    items: [{ name: "Velora Chronograph Gold", qty: 1, price: 12999 }],
    total: 13779,
    status: "Processing",
    payment: "UPI",
    date: daysAgo(0, 10, 42),
  },
  {
    id: "VEL-1047",
    customer: "Priya Nair",
    email: "priya.nair@example.com",
    phone: "+91 90123 45678",
    city: "Kochi",
    address: "12, Marine Drive, Kochi, Kerala 682031",
    items: [
      { name: "Aura by Velora Rose Gold", qty: 1, price: 7499 },
      { name: "Velora Classic Leather Strap", qty: 1, price: 4750 },
    ],
    total: 12984,
    status: "Shipped",
    payment: "Card",
    date: daysAgo(1, 15, 5),
  },
  {
    id: "VEL-1046",
    customer: "Rahul Verma",
    email: "rahul.verma@example.com",
    phone: "+91 99887 76655",
    city: "New Delhi",
    address: "B-18, Connaught Place, New Delhi 110001",
    items: [{ name: "Velora Smart Watch Blue", qty: 1, price: 8999 }],
    total: 9539,
    status: "Delivered",
    payment: "Card",
    date: daysAgo(3, 9, 30),
  },
  {
    id: "VEL-1045",
    customer: "Sneha Iyer",
    email: "sneha.iyer@example.com",
    phone: "+91 97654 32109",
    city: "Chennai",
    address: "8, Anna Salai, Teynampet, Chennai, Tamil Nadu 600018",
    items: [{ name: "Velora Pearl Dial Bracelet", qty: 1, price: 6250 }],
    total: 6625,
    status: "Delivered",
    payment: "UPI",
    date: daysAgo(5, 18, 12),
  },
  {
    id: "VEL-1044",
    customer: "Karthik Raman",
    email: "karthik.raman@example.com",
    phone: "+91 91234 56780",
    city: "Coimbatore",
    address: "21, RS Puram, Coimbatore, Tamil Nadu 641002",
    items: [
      { name: "Velora Premium Automatic", qty: 1, price: 16499 },
      { name: "Velora Smart Watch Black", qty: 2, price: 5499 },
    ],
    total: 29145,
    status: "Shipped",
    payment: "Net Banking",
    date: daysAgo(7, 12, 48),
  },
  {
    id: "VEL-1043",
    customer: "Meera Krishnan",
    email: "meera.krishnan@example.com",
    phone: "+91 95555 12345",
    city: "Hyderabad",
    address: "Plot 9, Jubilee Hills, Hyderabad, Telangana 500033",
    items: [{ name: "Velora Minimal Grey Dial", qty: 1, price: 3999 }],
    total: 4239,
    status: "Cancelled",
    payment: "Cash on Delivery",
    date: daysAgo(9, 14, 15),
  },
  {
    id: "VEL-1042",
    customer: "Vikram Singh",
    email: "vikram.singh@example.com",
    phone: "+91 93333 44556",
    city: "Mumbai",
    address: "1104, Linking Road, Bandra West, Mumbai, Maharashtra 400050",
    items: [{ name: "Velora Diver Steel", qty: 1, price: 11499 }],
    total: 12189,
    status: "Delivered",
    payment: "Card",
    date: daysAgo(13, 16, 40),
  },
  {
    id: "VEL-1041",
    customer: "Ananya Das",
    email: "ananya.das@example.com",
    phone: "+91 98888 22334",
    city: "Kolkata",
    address: "17, Park Street, Kolkata, West Bengal 700016",
    items: [{ name: "Aura by Velora Evening Edit", qty: 1, price: 8299 }],
    total: 8797,
    status: "Delivered",
    payment: "UPI",
    date: daysAgo(18, 11, 5),
  },
];

export function readOrders() {
  try {
    let raw = localStorage.getItem(ORDERS_KEY);
    // One-time migration from the first single-tenant admin build.
    if (raw == null) {
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy != null) {
        localStorage.setItem(ORDERS_KEY, legacy);
        raw = legacy;
      }
    }
    const parsed = JSON.parse(raw || "null");
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // fall through to seed
  }
  const seeded = seedOrders();
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(seeded));
  } catch {
    // storage may be unavailable; still return the seed for this render
  }
  return seeded;
}

export function writeOrders(list) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(list));
  window.dispatchEvent(new Event("veloraOrdersUpdated"));
}

export function addOrder({ customer, email = "", phone = "", city = "", address = "", payment = "Cash on Delivery", items = [], total = 0 }) {
  const orders = readOrders();
  const highest = orders.reduce((max, order) => {
    const num = parseInt(String(order.id || "").replace(/\D/g, ""), 10);
    return Number.isFinite(num) && num > max ? num : max;
  }, 1048);
  const order = {
    id: `VEL-${highest + 1}`,
    customer: customer || "Guest",
    email,
    phone,
    city,
    address,
    items,
    total: Math.round(total),
    status: "Processing",
    payment,
    date: new Date().toISOString(),
    tenantId: STOREFRONT_TENANT_ID,
  };
  writeOrders([order, ...orders]);
  return order;
}

export const ORDER_STATUSES = ["Processing", "Shipped", "Delivered", "Cancelled"];
