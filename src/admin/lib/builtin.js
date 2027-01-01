// Static VELORA watch catalogue (382 built-in products) exposed as the "t_velora" tenant catalogue.
import menWatches from "../../data/menWatches";
import womenWatches from "../../data/womenWatches";
import analogWatches from "../../data/analogWatches";
import smartWatches from "../../data/smartWatches";
import premiumWatches from "../../data/premiumWatches";
import newArrivals from "../../data/newArrivals";
import saleWatches from "../../data/saleWatches";
import placeholderImage from "../../assets/images/products/men/Men1.webp";
import { STOREFRONT_TENANT_ID } from "../../utils/tenantKeys";

export { STOREFRONT_TENANT_ID };
export const PLACEHOLDER_IMAGE = placeholderImage;

/** Built-in watch type id (system type, never deletable / structurally locked). */
export const WATCH_TYPE_ID = "ty_velora_watches";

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

/** Built-in watch rows for a tenant (only t_velora has a built-in catalogue). */
export function getBuiltinRows(tenantId, edits = {}) {
  if (tenantId !== STOREFRONT_TENANT_ID) return [];
  const rows = [];
  SOURCES.forEach((src) => {
    src.data.forEach((item, index) => {
      const uid = `${src.key}:${index}`;
      const edit = edits[uid] || {};
      const price = Number(edit.price ?? item.price) || 0;
      rows.push({
        uid,
        builtin: true,
        tenantId,
        source: src.key,
        sourceLabel: src.label,
        color: src.color,
        typeId: edit.typeId || WATCH_TYPE_ID,
        name: edit.name ?? item.name,
        brand: item.brand || "VELORA | ",
        category: edit.category ?? item.category ?? src.category,
        collection: src.key,
        description: edit.description ?? item.description ?? "",
        price,
        image: edit.image ?? item.image,
        badge: edit.badge ?? item.badge ?? "",
        hidden: !!edit.hidden,
        edited: Object.keys(edit).some((k) => k !== "hidden" && edit[k] !== undefined),
        unitFamily: edit.unitFamily || "count",
        unit: edit.unit || "piece",
        variantMode: edit.variantMode || "simple",
        variants: Array.isArray(edit.variants) ? edit.variants : [],
        attributes: edit.attributes || {},
        stock: edit.stock ?? null,
      });
    });
  });
  return rows;
}
