// Tenant registry (platform-owned). This is the only key that spans tenants and
// only the platform admin pages ever read it.

import { tenantKey, TENANT_ID_PATTERN } from "../../utils/tenantKeys";

export const TENANTS_KEY = "velora.tenants.v1";
export const TENANTS_EVENT = "veloraTenantsUpdated";

export const PLANS = ["Starter", "Growth", "Enterprise"];

export const DEFAULT_TENANTS = [
  {
    id: "t_velora",
    name: "Velora Watches",
    slug: "velora",
    tagline: "Timeless by Design",
    owner: "Najath",
    email: "care@velora.example",
    phone: "+91 90000 00000",
    plan: "Growth",
    status: "active",
    color: "#c9a24b",
    createdAt: "2025-01-12T09:00:00.000Z",
    templateKeys: ["watches"],
    demo: true,
  },
  {
    id: "t_aura",
    name: "Aura Apparel",
    slug: "aura",
    tagline: "Everyday drapes, festive edits",
    owner: "Divya Ramesh",
    email: "hello@aura.example",
    phone: "+91 90000 10001",
    plan: "Growth",
    status: "active",
    color: "#b06a7a",
    createdAt: "2025-03-04T09:00:00.000Z",
    templateKeys: ["apparel"],
    demo: true,
  },
  {
    id: "t_nila",
    name: "Nila Spice Mart",
    slug: "nila",
    tagline: "Fresh from the Nilgiris",
    owner: "Suresh Kumar",
    email: "orders@nila.example",
    phone: "+91 90000 10002",
    plan: "Starter",
    status: "active",
    color: "#2f7a45",
    createdAt: "2025-05-21T09:00:00.000Z",
    templateKeys: ["grocery"],
    demo: true,
  },
  {
    id: "t_weave",
    name: "Weave & Co Fabrics",
    slug: "weave",
    tagline: "Handloom by the metre",
    owner: "Meenakshi Sundaram",
    email: "desk@weave.example",
    phone: "+91 90000 10003",
    plan: "Starter",
    status: "active",
    color: "#3b5f9e",
    createdAt: "2025-07-09T09:00:00.000Z",
    templateKeys: ["fabrics"],
    demo: true,
  },
];

const normalizeTenant = (raw) => {
  if (!raw || typeof raw !== "object" || !raw.id) return null;
  return {
    id: raw.id,
    name: String(raw.name || raw.id),
    slug: String(raw.slug || raw.id.replace(/^t_/, "")),
    tagline: String(raw.tagline || ""),
    owner: String(raw.owner || ""),
    email: String(raw.email || ""),
    phone: String(raw.phone || ""),
    plan: PLANS.includes(raw.plan) ? raw.plan : "Starter",
    status: raw.status === "suspended" ? "suspended" : "active",
    color: typeof raw.color === "string" && raw.color ? raw.color : "#8a6424",
    createdAt: raw.createdAt || new Date().toISOString(),
    templateKeys: Array.isArray(raw.templateKeys) ? raw.templateKeys.filter(Boolean) : [],
    demo: !!raw.demo,
  };
};

export function readTenants() {
  try {
    const raw = JSON.parse(localStorage.getItem(TENANTS_KEY) || "null");
    if (Array.isArray(raw)) {
      return raw.map(normalizeTenant).filter(Boolean);
    }
  } catch {
    // fall through to seed
  }
  const seeded = DEFAULT_TENANTS.map(normalizeTenant);
  try {
    localStorage.setItem(TENANTS_KEY, JSON.stringify(seeded));
  } catch {
    // storage unavailable — still return the defaults for this render
  }
  return seeded;
}

export function writeTenants(list) {
  const next = (Array.isArray(list) ? list : []).map(normalizeTenant).filter(Boolean);
  localStorage.setItem(TENANTS_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(TENANTS_EVENT));
}

export function getTenant(tenantId) {
  if (!tenantId) return null;
  return readTenants().find((tenant) => tenant.id === tenantId) || null;
}

export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
}

export function tenantIdFromSlug(slug) {
  const clean = slugify(slug).replace(/-/g, "_");
  if (!clean) return "";
  return `t_${clean}`;
}

export function addTenantRecord(input) {
  const name = String(input?.name || "").trim();
  if (!name) return { ok: false, error: "Tenant / store name is required." };

  const slug = slugify(input.slug || name);
  if (!slug || slug.length < 2) {
    return { ok: false, error: "Slug must be at least 2 characters (letters, numbers, dashes)." };
  }

  const id = tenantIdFromSlug(slug);
  if (!TENANT_ID_PATTERN.test(id)) {
    return { ok: false, error: "Slug is not valid. Use 2–24 letters or numbers." };
  }

  const tenants = readTenants();
  if (tenants.some((tenant) => tenant.id === id || tenant.slug === slug)) {
    return { ok: false, error: `A tenant with the id "${id}" already exists.` };
  }

  const tenant = normalizeTenant({
    ...input,
    id,
    slug,
    name,
    status: "active",
    demo: false,
    createdAt: new Date().toISOString(),
  });

  writeTenants([...tenants, tenant]);
  return { ok: true, tenant };
}

export function updateTenantRecord(tenantId, patch) {
  const tenants = readTenants();
  const index = tenants.findIndex((tenant) => tenant.id === tenantId);
  if (index === -1) return { ok: false, error: "Tenant not found." };
  const next = { ...tenants[index], ...patch, id: tenantId, slug: tenants[index].slug };
  tenants[index] = normalizeTenant(next);
  writeTenants(tenants);
  return { ok: true, tenant: tenants[index] };
}

export function deleteTenantRecord(tenantId) {
  const tenants = readTenants();
  if (!tenants.some((tenant) => tenant.id === tenantId)) {
    return { ok: false, error: "Tenant not found." };
  }
  if (tenantId === "t_velora") {
    return { ok: false, error: "Velora Watches is the built-in storefront tenant and cannot be deleted." };
  }
  try {
    const prefix = `velora.t.${tenantId}.`;
    const keys = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignore storage issues
  }
  writeTenants(tenants.filter((tenant) => tenant.id !== tenantId));
  return { ok: true };
}

export { tenantKey };
