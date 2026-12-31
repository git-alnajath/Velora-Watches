// Shared between the Admin panel (writes) and the storefront (reads).
// Frontend-only persistence layer — swap these helpers for API calls when the backend is ready.

export const PRODUCT_OVERRIDES_KEY = "velora.admin.productOverrides.v1";

const emptyState = () => ({ edits: {}, custom: [] });

export function readProductOverrides() {
  try {
    const raw = JSON.parse(localStorage.getItem(PRODUCT_OVERRIDES_KEY) || "null");
    if (!raw || typeof raw !== "object") return emptyState();
    return {
      edits: raw.edits && typeof raw.edits === "object" ? raw.edits : {},
      custom: Array.isArray(raw.custom) ? raw.custom : [],
    };
  } catch {
    return emptyState();
  }
}

export function writeProductOverrides(state) {
  const next = {
    edits: state?.edits && typeof state.edits === "object" ? state.edits : {},
    custom: Array.isArray(state?.custom) ? state.custom : [],
  };
  localStorage.setItem(PRODUCT_OVERRIDES_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("veloraProductsUpdated"));
}

const EDITABLE_FIELDS = ["name", "description", "price", "badge", "image"];

/**
 * Apply admin edits, visibility and custom products to a storefront collection.
 * `source` must match one of the keys in src/admin/adminStore.js (men, women, analog, ...).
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
    .filter((entry) => entry.source === source)
    .forEach((entry) => {
      out.push({
        key: entry.uid,
        brand: entry.brand || "VELORA | ",
        name: entry.name,
        category: entry.category || "",
        description: entry.description || "",
        price: Number(entry.price) || 0,
        image: entry.image,
        badge: entry.badge || "",
      });
    });

  return out;
}
