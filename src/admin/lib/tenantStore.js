// Tenant-scoped data layer for the multi-tenant admin console (frontend-only demo).
//
// Isolation rules used here:
//  - every tenant module function requires a tenantId and reads/writes ONLY that
//    tenant's keys (`velora.t.<tenantId>.<module>.v1`);
//  - readTenantTypes / catalog builders drop records whose tenantId does not match;
//  - cross-tenant reads exist only in platformGetOverview() for the platform console.
// A real backend must enforce the same rules per authenticated request.

import { tenantKey, STOREFRONT_TENANT_ID } from "../../utils/tenantKeys";
import { readOrders, writeOrders, ORDER_STATUSES } from "../../utils/orders";
import { readTenants, getTenant } from "./tenants";
import {
  ensureTenantSeed,
  ensureAllSeeds,
  demoCustomersFor,
  buildDefaultSettings,
  initTenantData,
  watchSystemType,
} from "./seed";
import { getBuiltinRows, WATCH_TYPE_ID, PLACEHOLDER_IMAGE, SOURCE_MAP, SOURCES } from "./builtin";
import {
  UNIT_FAMILIES,
  VARIANT_MODES,
  SIZE_CHART_UNITS,
  isUnitInFamily,
  unitsForFamily,
  unitShort,
} from "./units";
import { uid } from "./templates";

export const PRODUCTS_EVENT = "veloraProductsUpdated";
export const ORDERS_EVENT = "veloraOrdersUpdated";
export const TYPES_EVENT = "veloraTypesUpdated";

const SOURCE_LABELS = SOURCES.reduce((acc, src) => {
  acc[src.key] = src.label;
  return acc;
}, {});

const LEGACY_KEYS = [
  "velora.admin.productOverrides.v1",
  "velora.admin.orders.v1",
  "velora.admin.settings.v1",
];

const readJson = (key, fallback) => {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "null");
    return raw ?? fallback;
  } catch {
    return fallback;
  }
};

export { initTenantData };

// ------------------------------------------------------------------ tenant products
export function readTenantProducts(tenantId) {
  const raw = readJson(tenantKey(tenantId, "products"), null);
  if (!raw || typeof raw !== "object") return { edits: {}, custom: [] };
  return {
    edits: raw.edits && typeof raw.edits === "object" ? raw.edits : {},
    custom: Array.isArray(raw.custom) ? raw.custom : [],
  };
}

export function writeTenantProducts(tenantId, state) {
  const next = {
    edits: state?.edits && typeof state.edits === "object" ? state.edits : {},
    custom: Array.isArray(state?.custom) ? state.custom : [],
  };
  localStorage.setItem(tenantKey(tenantId, "products"), JSON.stringify(next));
  window.dispatchEvent(new Event(PRODUCTS_EVENT));
}

// ------------------------------------------------------------------ tenant product types
export function readTenantTypes(tenantId) {
  ensureTenantSeed(tenantId);
  let raw = readJson(tenantKey(tenantId, "types"), null);
  // Never return types that belong to another tenant.
  if (Array.isArray(raw)) {
    raw = raw.filter((type) => type && type.id && type.tenantId === tenantId);
  }
  if (!Array.isArray(raw) || raw.length === 0) {
    if (tenantId === STOREFRONT_TENANT_ID) {
      // Self-heal the built-in watch type so Velora's catalogue always has a home type.
      const repaired = [watchSystemType(tenantId)];
      try {
        localStorage.setItem(tenantKey(tenantId, "types"), JSON.stringify(repaired));
      } catch {
        // ignore storage issues
      }
      return repaired;
    }
    return [];
  }
  return raw.map((type) => ({
    ...type,
    attributes: Array.isArray(type.attributes) ? type.attributes : [],
    unitOptions: Array.isArray(type.unitOptions) ? type.unitOptions : [],
    sizeChart: type.sizeChart || null,
  }));
}

function cleanString(value) {
  return String(value ?? "").trim();
}

function sanitizeTypePayload(tenantId, payload, existing, productCount) {
  const name = cleanString(payload.name);
  if (!name) return { error: "Type name is required." };
  if (name.length > 60) return { error: "Type name must be 60 characters or fewer." };

  const locked =
    existing && (existing.isSystem || productCount > 0)
      ? {
          unitFamily: existing.unitFamily,
          baseUnit: existing.baseUnit,
          variantMode: existing.variantMode,
        }
      : null;

  const unitFamily = locked ? locked.unitFamily : payload.unitFamily;
  const variantMode = locked ? locked.variantMode : payload.variantMode;

  if (!UNIT_FAMILIES[unitFamily]) return { error: "Choose a valid unit family." };
  if (!VARIANT_MODES[variantMode]) return { error: "Choose a valid variant mode." };

  let baseUnit = locked ? locked.baseUnit : payload.baseUnit;
  if (!isUnitInFamily(unitFamily, baseUnit)) {
    if (locked) return { error: "Base unit does not match the locked unit family." };
    baseUnit = unitsForFamily(unitFamily)[0]?.value;
  }

  // Attributes
  const attributes = [];
  const attrLabels = new Set();
  for (const rawAttr of Array.isArray(payload.attributes) ? payload.attributes : []) {
    const label = cleanString(rawAttr.label);
    if (!label) return { error: "Every attribute needs a label (or remove the empty row)." };
    const key = label.toLowerCase();
    if (attrLabels.has(key)) return { error: `Duplicate attribute "${label}".` };
    attrLabels.add(key);
    const inputType = ["text", "number", "select"].includes(rawAttr.inputType)
      ? rawAttr.inputType
      : "text";
    let options;
    if (inputType === "select") {
      const seen = new Set();
      options = (Array.isArray(rawAttr.options) ? rawAttr.options : [])
        .map(cleanString)
        .filter((opt) => {
          if (!opt) return false;
          const k = opt.toLowerCase();
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      if (!options.length) {
        return { error: `Attribute "${label}" is a dropdown — add at least one option.` };
      }
    }
    attributes.push({
      id: rawAttr.id || uid("attr"),
      label,
      inputType,
      ...(inputType === "select" ? { options } : {}),
      required: !!rawAttr.required,
    });
  }
  if (attributes.length > 24) return { error: "A product type can have at most 24 attributes." };

  // Unit / pack options
  let unitOptions = [];
  if (variantMode === "unit") {
    const labels = new Set();
    for (const rawOpt of Array.isArray(payload.unitOptions) ? payload.unitOptions : []) {
      const qty = Number(rawOpt.qty);
      const label = cleanString(rawOpt.label) || (Number.isFinite(qty) && qty > 0 ? `${qty} ${unitShort(baseUnit)}` : "");
      if (!label) return { error: "Every pack option needs a label or a quantity." };
      if (!Number.isFinite(qty) || qty <= 0) {
        return { error: `Quantity for "${label}" must be greater than 0 (in ${unitShort(baseUnit)}).` };
      }
      const key = label.toLowerCase();
      if (labels.has(key)) return { error: `Duplicate pack option "${label}".` };
      labels.add(key);
      unitOptions.push({ id: rawOpt.id || uid("uo"), label, qty });
    }
    if (!unitOptions.length) {
      return { error: "Unit / pack pricing needs at least one option (for example 250 g, 500 g, 1 kg)." };
    }
  }

  // Size chart
  let sizeChart = null;
  if (variantMode === "size") {
    const rawChart = payload.sizeChart || {};
    const chartUnit = SIZE_CHART_UNITS.some((u) => u.value === rawChart.unit) ? rawChart.unit : "in";
    const columns = [];
    const colLabels = new Set();
    for (const rawCol of Array.isArray(rawChart.columns) ? rawChart.columns : []) {
      const label = cleanString(rawCol.label);
      if (!label) return { error: "Every size-chart column needs a label (or remove the empty column)." };
      const key = label.toLowerCase();
      if (colLabels.has(key)) return { error: `Duplicate size-chart column "${label}".` };
      colLabels.add(key);
      columns.push({ id: rawCol.id || uid("col"), label });
    }
    if (!columns.length) return { error: "A size chart needs at least one measurement column." };

    const rows = [];
    const rowLabels = new Set();
    for (const rawRow of Array.isArray(rawChart.rows) ? rawChart.rows : []) {
      const label = cleanString(rawRow.label);
      if (!label) return { error: "Every size row needs a label (for example S, M, L)." };
      const key = label.toLowerCase();
      if (rowLabels.has(key)) return { error: `Duplicate size "${label}".` };
      rowLabels.add(key);
      const values = {};
      columns.forEach((col) => {
        values[col.id] = cleanString(rawRow.values?.[col.id]);
      });
      rows.push({ label, values });
    }
    if (!rows.length) return { error: "A size chart needs at least one size row." };
    sizeChart = { unit: chartUnit, columns, rows };
  }

  return {
    type: {
      id: existing?.id || payload.id || uid("ty"),
      tenantId,
      name,
      description: cleanString(payload.description),
      color: /^#[0-9a-fA-F]{6}$/.test(String(payload.color || "")) ? payload.color : "#8a6424",
      unitFamily,
      baseUnit,
      variantMode,
      attributes,
      unitOptions,
      sizeChart,
      isSystem: !!existing?.isSystem,
      templateKey: existing?.templateKey ?? payload.templateKey ?? null,
      createdAt: existing?.createdAt || new Date().toISOString(),
    },
  };
}

export function upsertTenantType(tenantId, payload) {
  const types = readTenantTypes(tenantId);
  const existing = types.find((type) => type.id === payload.id) || null;
  const productCount = existing
    ? getTenantCatalog(tenantId).filter((product) => product.typeId === existing.id).length
    : 0;

  const result = sanitizeTypePayload(tenantId, payload, existing, productCount);
  if (result.error) return { ok: false, error: result.error };

  if (existing && productCount > 0) {
    const locked = ["unitFamily", "baseUnit", "variantMode"];
    const changed = locked.some((field) => existing[field] !== result.type[field]);
    if (changed) {
      return {
        ok: false,
        error: `This type is used by ${productCount} product${productCount === 1 ? "" : "s"} — unit family, base unit and variant mode are locked. Duplicate the idea as a new type instead.`,
      };
    }
  }

  const next = existing
    ? types.map((type) => (type.id === existing.id ? result.type : type))
    : [...types, result.type];
  localStorage.setItem(tenantKey(tenantId, "types"), JSON.stringify(next));
  window.dispatchEvent(new Event(TYPES_EVENT));
  return { ok: true, type: result.type };
}

export function deleteTenantType(tenantId, typeId) {
  const types = readTenantTypes(tenantId);
  const type = types.find((item) => item.id === typeId);
  if (!type) return { ok: false, error: "Product type not found." };
  if (type.isSystem) return { ok: false, error: "System types are protected and cannot be deleted." };
  const inUse = getTenantCatalog(tenantId).filter((product) => product.typeId === typeId).length;
  if (inUse > 0) {
    return {
      ok: false,
      error: `"${type.name}" is used by ${inUse} product${inUse === 1 ? "" : "s"}. Move or delete those products first.`,
    };
  }
  localStorage.setItem(
    tenantKey(tenantId, "types"),
    JSON.stringify(types.filter((item) => item.id !== typeId))
  );
  window.dispatchEvent(new Event(TYPES_EVENT));
  return { ok: true };
}

// ------------------------------------------------------------------ catalogue rows
function finalizeRow(row, type, tenantId) {
  const variantMode = row.variantMode || type?.variantMode || "simple";
  const stored = Array.isArray(row.variants) ? row.variants : [];
  let variants = [];

  if (variantMode !== "simple") {
    if (stored.length) {
      variants = stored.map((variant, index) => ({
        id: variant.id || `v_${index}`,
        label: cleanString(variant.label) || `Option ${index + 1}`,
        ...(variant.qty != null && variant.qty !== ""
          ? { qty: Number(variant.qty) || 0 }
          : {}),
        price: Number(variant.price) || 0,
        stock:
          variant.stock === "" || variant.stock == null ? null : Number(variant.stock),
      }));
    } else if (variantMode === "size") {
      variants = (type?.sizeChart?.rows || []).map((sizeRow, index) => ({
        id: `v_${index}`,
        label: sizeRow.label,
        price: Number(row.price) || 0,
        stock: null,
      }));
    } else {
      variants = (type?.unitOptions || []).map((option, index) => ({
        id: option.id || `v_${index}`,
        label: option.label || `${option.qty} ${unitShort(type.baseUnit)}`,
        qty: option.qty,
        price: Number(row.price) || 0,
        stock: null,
      }));
    }
  }

  const prices = variants.map((variant) => variant.price);
  const basePrice = Number(row.price) || 0;
  const priceMin =
    variantMode === "simple" ? basePrice : prices.length ? Math.min(...prices) : basePrice;
  const priceMax =
    variantMode === "simple" ? basePrice : prices.length ? Math.max(...prices) : basePrice;

  let stock = null;
  if (variantMode === "simple") {
    stock = row.stock == null || row.stock === "" ? null : Number(row.stock);
  } else if (
    variants.length &&
    variants.every((variant) => typeof variant.stock === "number" && Number.isFinite(variant.stock))
  ) {
    stock = variants.reduce((sum, variant) => sum + variant.stock, 0);
  }

  return {
    ...row,
    tenantId,
    typeId: type?.id || row.typeId || null,
    typeName: type?.name || row.typeName || "Unassigned",
    typeColor: type?.color || "#8a6424",
    variantMode,
    unitFamily: row.unitFamily || type?.unitFamily || "count",
    unit: row.unit || type?.baseUnit || "piece",
    variants,
    attributes: row.attributes && typeof row.attributes === "object" ? row.attributes : {},
    price: priceMin,
    priceMin,
    priceMax,
    stock,
    image: row.image || PLACEHOLDER_IMAGE,
    hidden: !!row.hidden,
    builtin: !!row.builtin,
  };
}

/** Full catalogue for ONE tenant: built-in rows (with edits) + that tenant's custom products. */
export function getTenantCatalog(tenantId) {
  const tenant = getTenant(tenantId);
  if (!tenant) return [];
  const types = readTenantTypes(tenantId);
  const products = readTenantProducts(tenantId);
  const typeMap = new Map(types.map((type) => [type.id, type]));
  const fallbackType = types.find((type) => type.isSystem) || types[0] || null;

  const rows = [];

  getBuiltinRows(tenantId, products.edits).forEach((row) => {
    rows.push(finalizeRow(row, typeMap.get(row.typeId) || fallbackType, tenantId));
  });

  products.custom.forEach((entry) => {
    const type = typeMap.get(entry.typeId) || fallbackType;
    rows.push(
      finalizeRow(
        {
          uid: entry.uid,
          builtin: false,
          source: entry.source || "premium",
          sourceLabel: SOURCE_LABELS[entry.source] || type?.name || "—",
          color: entry.color || type?.color || "#8a6424",
          name: entry.name,
          brand: entry.brand || `${tenant.name} | `,
          category: entry.category || "",
          description: entry.description || "",
          price: entry.price,
          image: entry.image || PLACEHOLDER_IMAGE,
          badge: entry.badge || "",
          hidden: !!entry.hidden,
          edited: false,
          stock: entry.stock ?? null,
          unitFamily: entry.unitFamily,
          unit: entry.unit,
          variantMode: entry.variantMode,
          variants: entry.variants,
          attributes: entry.attributes,
        },
        type,
        tenantId
      )
    );
  });

  return rows;
}

export function getCatalogStats(catalog) {
  const visible = catalog.filter((product) => !product.hidden);
  const totalValue = visible.reduce((sum, product) => sum + product.price, 0);
  const average = visible.length ? totalValue / visible.length : 0;
  const hidden = catalog.length - visible.length;
  const custom = catalog.filter((product) => !product.builtin).length;
  const edited = catalog.filter((product) => product.builtin && product.edited).length;
  const typeIds = new Set(catalog.map((product) => product.typeId).filter(Boolean));
  return { total: catalog.length, visible: visible.length, hidden, custom, edited, totalValue, average, types: typeIds.size };
}

// ------------------------------------------------------------------ tenant orders
export function getTenantOrders(tenantId) {
  ensureTenantSeed(tenantId);
  if (tenantId === STOREFRONT_TENANT_ID) return readOrders();
  const raw = readJson(tenantKey(tenantId, "orders"), null);
  return Array.isArray(raw) ? raw : [];
}

export function writeTenantOrders(tenantId, list) {
  if (tenantId === STOREFRONT_TENANT_ID) {
    writeOrders(list);
    return;
  }
  localStorage.setItem(tenantKey(tenantId, "orders"), JSON.stringify(list));
  window.dispatchEvent(new Event(ORDERS_EVENT));
}

export function updateTenantOrderStatus(tenantId, orderId, status) {
  if (!ORDER_STATUSES.includes(status)) return { ok: false, error: "Invalid order status." };
  const next = getTenantOrders(tenantId).map((order) =>
    order.id === orderId ? { ...order, status } : order
  );
  writeTenantOrders(tenantId, next);
  return { ok: true };
}

// ------------------------------------------------------------------ tenant customers
export function listTenantCustomers(tenantId) {
  const orders = getTenantOrders(tenantId);
  const map = new Map();

  demoCustomersFor(tenantId).forEach((customer) => {
    map.set(customer.name.toLowerCase(), {
      ...customer,
      registered: false,
      orders: 0,
      spent: 0,
    });
  });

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

  // Storefront accounts only exist for the Velora tenant (the only storefront in this repo).
  if (tenantId === STOREFRONT_TENANT_ID) {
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
  }

  return Array.from(map.values()).sort((a, b) => b.spent - a.spent);
}

// ------------------------------------------------------------------ tenant settings
export function readTenantSettings(tenantId) {
  ensureTenantSeed(tenantId);
  const tenant = getTenant(tenantId);
  const base = buildDefaultSettings(tenant);
  const raw = readJson(tenantKey(tenantId, "settings"), null);
  if (raw && typeof raw === "object") return { ...base, ...raw };
  return base;
}

export function saveTenantSettings(tenantId, patch) {
  const next = { ...readTenantSettings(tenantId), ...patch };
  localStorage.setItem(tenantKey(tenantId, "settings"), JSON.stringify(next));
  return next;
}

// ------------------------------------------------------------------ tenant reset
/** Reset ONE tenant's workspace back to its seed. Other tenants are untouched. */
export function resetTenantData(tenantId) {
  try {
    ["types", "products", "orders", "customers", "settings"].forEach((part) => {
      localStorage.removeItem(tenantKey(tenantId, part));
    });
    if (tenantId === STOREFRONT_TENANT_ID) {
      LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
    }
  } catch {
    // ignore storage issues
  }
  ensureTenantSeed(tenantId);
  window.dispatchEvent(new Event(TYPES_EVENT));
  window.dispatchEvent(new Event(PRODUCTS_EVENT));
  window.dispatchEvent(new Event(ORDERS_EVENT));
}

export function resetAllTenantsData() {
  readTenants().forEach((tenant) => resetTenantData(tenant.id));
}

// ------------------------------------------------------------------ platform-only overview
/** Cross-tenant snapshot for the platform console ONLY (never call from tenant pages). */
export function platformGetOverview() {
  ensureAllSeeds();
  const recentOrders = [];
  const tenants = readTenants().map((tenant) => {
    const catalog = getTenantCatalog(tenant.id);
    const stats = getCatalogStats(catalog);
    const orders = getTenantOrders(tenant.id);
    const customers = listTenantCustomers(tenant.id);
    const types = readTenantTypes(tenant.id);
    const revenue = orders
      .filter((order) => order.status !== "Cancelled")
      .reduce((sum, order) => sum + (Number(order.total) || 0), 0);
    const pending = orders.filter((order) => order.status === "Processing").length;

    orders.slice(0, 3).forEach((order) => {
      recentOrders.push({
        ...order,
        tenantId: tenant.id,
        tenantName: tenant.name,
        tenantColor: tenant.color,
      });
    });

    return {
      ...tenant,
      stats,
      ordersCount: orders.length,
      pending,
      revenue,
      customersCount: customers.length,
      typesCount: types.length,
    };
  });

  recentOrders.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totals = tenants.reduce(
    (acc, tenant) => ({
      tenants: acc.tenants + 1,
      active: acc.active + (tenant.status === "active" ? 1 : 0),
      revenue: acc.revenue + tenant.revenue,
      orders: acc.orders + tenant.ordersCount,
      pending: acc.pending + tenant.pending,
      products: acc.products + tenant.stats.visible,
      catalogueValue: acc.catalogueValue + tenant.stats.totalValue,
      customers: acc.customers + tenant.customersCount,
      types: acc.types + tenant.typesCount,
    }),
    {
      tenants: 0,
      active: 0,
      revenue: 0,
      orders: 0,
      pending: 0,
      products: 0,
      catalogueValue: 0,
      customers: 0,
      types: 0,
    }
  );

  return { tenants, totals, recentOrders: recentOrders.slice(0, 8) };
}

// Re-exported for pages that only need unit/format helpers alongside store helpers.
export { SOURCES, SOURCE_MAP, WATCH_TYPE_ID, PLACEHOLDER_IMAGE, unitShort };
