// Shared between the tenant admin (writes) and the Velora storefront (reads).
// The storefront in this repo belongs to tenant t_velora only; all keys are tenant-scoped.
// Frontend-only persistence layer — swap these helpers for API calls when the backend is ready.

import { STOREFRONT_TENANT_ID, tenantKey } from "./tenantKeys";

export const PRODUCT_OVERRIDES_KEY = tenantKey(STOREFRONT_TENANT_ID, "products");
const LEGACY_KEY = "velora.admin.productOverrides.v1";

const emptyState = () => ({ edits: {}, custom: [] });

function normalize(raw) {
  if (!raw || typeof raw !== "object") return emptyState();
  return {
    edits: raw.edits && typeof raw.edits === "object" ? raw.edits : {},
    custom: Array.isArray(raw.custom) ? raw.custom : [],
  };
}

export function readProductOverrides() {
  try {
    let raw = localStorage.getItem(PRODUCT_OVERRIDES_KEY);
    // One-time migration from the first single-tenant admin build.
    if (raw == null) {
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy != null) {
        localStorage.setItem(PRODUCT_OVERRIDES_KEY, legacy);
        raw = legacy;
      }
    }
    return normalize(JSON.parse(raw || "null"));
  } catch {
    return emptyState();
  }
}

export function writeProductOverrides(state) {
  const next = normalize(state);
  localStorage.setItem(PRODUCT_OVERRIDES_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("veloraProductsUpdated"));
}

const EDITABLE_FIELDS = ["name", "description", "price", "badge", "image"];

/**
 * Apply admin edits, visibility and custom products to a storefront collection.
 * `source` must match one of the collection keys in src/admin/lib/builtin.js.
 */
export function applyProductOverrides(source, list = []) {
  const { edits, custom } = readProductOverrides();

  const out = [];
  list.forEach((item, index) => {
    const edit = edits[`${source}:${index}`];
    if (!edit) {
      out.push(item);
      return;
    }
    if (edit.hidden) return;
    const merged = { ...item };
    EDITABLE_FIELDS.forEach((field) => {
      if (edit[field] !== undefined) merged[field] = edit[field];
    });
    merged.price = Number(merged.price) || 0;
    out.push(merged);
  });

  custom
    .filter((entry) => entry.source === source && !entry.hidden)
    .forEach((entry) => {
      const variantPrices = (entry.variants || [])
        .map((variant) => Number(variant.price))
        .filter((value) => Number.isFinite(value));
      const price =
        Number(entry.price ?? (variantPrices.length ? Math.min(...variantPrices) : 0)) || 0;
      out.push({
        key: entry.uid,
        brand: entry.brand || "VELORA | ",
        name: entry.name,
        category: entry.category || "",
        description: entry.description || "",
        price,
        image: entry.image,
        badge: entry.badge || "",
      });
    });

  return out;
}
