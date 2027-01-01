import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  FiAlertCircle,
  FiBox,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiEyeOff,
  FiPlus,
  FiRefreshCw,
  FiRotateCcw,
  FiSearch,
  FiTrash2,
  FiUpload,
  FiX,
} from "react-icons/fi";
import "./admin.css";
import { useAdmin } from "./AdminContext";
import TenantRequired from "./TenantRequired";
import { PLACEHOLDER_IMAGE, SOURCES, SOURCE_MAP, WATCH_TYPE_ID } from "./lib/builtin";
import {
  VARIANT_MODES,
  formatINR,
  isUnitInFamily,
  unitShort,
  unitsForFamily,
} from "./lib/units";
import {
  PRODUCTS_EVENT,
  TYPES_EVENT,
  getTenantCatalog,
  readTenantProducts,
  readTenantTypes,
  writeTenantProducts,
} from "./lib/tenantStore";
import { STOREFRONT_TENANT_ID } from "../utils/tenantKeys";

const PAGE_SIZE = 10;
const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

function pageNumbers(total, current) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [1];
  if (current > 3) pages.push("start-ellipsis");
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p += 1) {
    pages.push(p);
  }
  if (current < total - 2) pages.push("end-ellipsis");
  pages.push(total);
  return pages;
}

function buildAttributes(type, existing = {}) {
  const out = {};
  (type?.attributes || []).forEach((attr) => {
    const value = existing?.[attr.id];
    out[attr.id] = value === undefined || value === null ? "" : String(value);
  });
  return out;
}

/** Build default variant rows for a type (used when the type changes in the modal). */
function buildVariants(type, basePrice = "", existing = null) {
  if (!type || type.variantMode === "simple") return [];
  const priceText =
    basePrice === "" || basePrice === null || basePrice === undefined ? "" : String(basePrice);

  if (type.variantMode === "size") {
    const sizeRows =
      type.sizeChart?.rows?.length ? type.sizeChart.rows : [{ label: "S" }, { label: "M" }, { label: "L" }];
    return sizeRows.map((row, index) => {
      const label = row.label || `Size ${index + 1}`;
      const match = existing?.find(
        (variant) => String(variant.label).toLowerCase() === label.toLowerCase()
      );
      return {
        id: match?.id || `v-${index}-${label.toLowerCase().replace(/[^a-z0-9]+/g, "")}`,
        label,
        qty: "",
        price: match ? String(match.price ?? "") : priceText,
        stock: match && match.stock != null ? String(match.stock) : "",
      };
    });
  }

  const options = type.unitOptions?.length ? type.unitOptions : [{ id: "uo-1", label: "", qty: 1 }];
  return options.map((option, index) => {
    const label = option.label || `${option.qty} ${unitShort(type.baseUnit)}`;
    const match = existing?.find(
      (variant) =>
        (option.id && variant.id === option.id) ||
        String(variant.label).toLowerCase() === label.toLowerCase()
    );
    return {
      id: option.id || `v-${index}`,
      label,
      qty: String(option.qty ?? ""),
      price: match ? String(match.price ?? "") : priceText,
      stock: match && match.stock != null ? String(match.stock) : "",
    };
  });
}

function ProductModal({ mode, product, tenant, types, isStorefrontTenant, onClose, onSave }) {
  const isEdit = mode === "edit";
  const isStorefrontTenantId = tenant?.id === STOREFRONT_TENANT_ID;

  const initialType =
    types.find((type) => type.id === product?.typeId) ||
    types.find((type) => type.isSystem) ||
    types[0] ||
    null;

  const [form, setForm] = useState(() => ({
    typeId: initialType?.id || "",
    name: product?.name || "",
    source: product?.source || "premium",
    badge: product?.badge || "",
    description: product?.description || "",
    image: product?.image || "",
    price: product ? String(product.price ?? "") : "",
    stock:
      product && product.variantMode === "simple" && product.stock != null
        ? String(product.stock)
        : "",
    unit:
      product?.unit && initialType && isUnitInFamily(initialType.unitFamily, product.unit)
        ? product.unit
        : initialType?.baseUnit || "",
  }));

  const [variants, setVariants] = useState(() => {
    if (!initialType || initialType.variantMode === "simple") return [];
    const stored = Array.isArray(product?.variants) ? product.variants : [];
    if (!stored.length) {
      // Add mode (or an older product with no saved rows): prefill from the type.
      return buildVariants(initialType, product ? String(product.price ?? "") : "", null);
    }
    return stored.map((variant, index) => ({
      id: variant.id || `v-${index}`,
      label: variant.label || "",
      qty: variant.qty != null ? String(variant.qty) : "",
      price: String(variant.price ?? ""),
      stock: variant.stock != null ? String(variant.stock) : "",
    }));
  });

  const [attributes, setAttributes] = useState(() =>
    buildAttributes(initialType, product?.attributes || {})
  );
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const selectedType = types.find((type) => type.id === form.typeId) || null;

  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleTypeChange = (nextId) => {
    const nextType = types.find((type) => type.id === nextId) || null;
    setForm((prev) => ({
      ...prev,
      typeId: nextId,
      unit: nextType?.baseUnit || "",
      stock: "",
    }));
    setVariants(buildVariants(nextType, form.price, null));
    setAttributes(buildAttributes(nextType, {}));
    setError("");
  };

  const updateVariant = (index, field, value) => {
    setVariants((prev) =>
      prev.map((variant, i) => (i === index ? { ...variant, [field]: value } : variant))
    );
  };

  const addSize = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `v-${Date.now().toString(36)}`,
        label: "",
        qty: "",
        price: form.price || "",
        stock: "",
      },
    ]);
  };

  const removeVariant = (index) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const updateAttribute = (attrId, value) => {
    setAttributes((prev) => ({ ...prev, [attrId]: value }));
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Image is larger than 1.5 MB. Choose a smaller file or paste an image URL.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      update("image", String(reader.result));
      setError("");
    };
    reader.onerror = () => setError("Could not read that image. Please try another file.");
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const type = selectedType;
    if (!type) {
      setError("Choose a product type first.");
      return;
    }

    const name = form.name.trim();
    if (!name) {
      setError("Product name is required.");
      return;
    }

    const unit = form.unit || type.baseUnit;
    if (!isUnitInFamily(type.unitFamily, unit)) {
      setError(`Unit must belong to the "${type.name}" type (${type.unitFamily} units only).`);
      return;
    }

    const cleanAttributes = {};
    for (const attr of type.attributes || []) {
      const raw = String(attributes[attr.id] ?? "").trim();
      if (!raw) {
        if (attr.required) {
          setError(`"${attr.label}" is required for ${type.name}.`);
          return;
        }
        continue;
      }
      if (attr.inputType === "number" && !Number.isFinite(Number(raw))) {
        setError(`"${attr.label}" must be a number.`);
        return;
      }
      if (attr.inputType === "select" && attr.options?.length && !attr.options.includes(raw)) {
        setError(`Choose a valid option for "${attr.label}".`);
        return;
      }
      cleanAttributes[attr.id] = attr.inputType === "number" ? Number(raw) : raw;
    }

    const basePayload = {
      typeId: type.id,
      typeName: type.name,
      name,
      description: form.description.trim(),
      image: form.image.trim(),
      badge: form.badge.trim(),
      unit,
      unitFamily: type.unitFamily,
      variantMode: type.variantMode,
      attributes: cleanAttributes,
      source: form.source,
    };

    let payload;

    if (type.variantMode === "simple") {
      const price = Number(form.price);
      if (String(form.price).trim() === "" || !Number.isFinite(price) || price < 0) {
        setError("Enter a valid price (0 or more).");
        return;
      }
      let stock = null;
      if (String(form.stock).trim() !== "") {
        const stockNumber = Number(form.stock);
        if (!Number.isInteger(stockNumber) || stockNumber < 0) {
          setError("Stock must be a whole number (0 or more), or leave it blank.");
          return;
        }
        stock = stockNumber;
      }
      payload = {
        ...basePayload,
        price: Math.round(price * 100) / 100,
        stock,
        variants: [],
      };
    } else {
      if (!variants.length) {
        setError(
          type.variantMode === "size"
            ? "Add at least one size with a price."
            : "This type has no pack options. Add options in Product types first."
        );
        return;
      }
      const seen = new Set();
      const cleaned = [];
      for (let i = 0; i < variants.length; i += 1) {
        const variant = variants[i];
        const label = String(variant.label || "").trim();
        if (!label) {
          setError("Every option needs a label.");
          return;
        }
        const key = label.toLowerCase();
        if (seen.has(key)) {
          setError(`Duplicate option "${label}". Each label must be unique within this product.`);
          return;
        }
        seen.add(key);
        const priceNumber = Number(variant.price);
        if (String(variant.price).trim() === "" || !Number.isFinite(priceNumber) || priceNumber < 0) {
          setError(`Enter a valid price for "${label}".`);
          return;
        }
        let stock = null;
        if (String(variant.stock).trim() !== "") {
          const stockNumber = Number(variant.stock);
          if (!Number.isInteger(stockNumber) || stockNumber < 0) {
            setError(`Stock for "${label}" must be a whole number (0 or more), or blank.`);
            return;
          }
          stock = stockNumber;
        }
        let qty = null;
        if (type.variantMode === "unit") {
          const qtyNumber = Number(variant.qty);
          if (!Number.isFinite(qtyNumber) || qtyNumber <= 0) {
            setError(`"${label}" needs a positive quantity in ${unitShort(type.baseUnit)}.`);
            return;
          }
          qty = qtyNumber;
        }
        cleaned.push({
          id: variant.id || `v-${cleaned.length}`,
          label,
          ...(qty != null ? { qty } : {}),
          price: Math.round(priceNumber * 100) / 100,
          stock,
        });
      }
      payload = {
        ...basePayload,
        variants: cleaned,
        price: Math.min(...cleaned.map((variant) => variant.price)),
        stock: null,
      };
    }

    onSave(payload);
  };

  return (
    <div
      className="adm-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        className="adm-modal adm-modal--xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="adm-product-modal-title"
        onSubmit={handleSubmit}
      >
        <div className="adm-modal-head">
          <div>
            <h3 id="adm-product-modal-title">{isEdit ? "Edit product" : "Add new product"}</h3>
            <p>
              {isEdit
                ? product.builtin
                  ? `Changes apply to this built-in product in ${tenant?.name || "this tenant"}.`
                  : `Update this product in ${tenant?.name || "this tenant"}'s catalogue.`
                : `New products are saved only to ${tenant?.name || "this tenant"}'s catalogue.`}
            </p>
          </div>
          <button type="button" className="adm-modal-close" onClick={onClose} aria-label="Close">
            <FiX aria-hidden="true" />
          </button>
        </div>

        <div className="adm-modal-body">
          {error && (
            <div className="adm-error" role="alert">
              <FiAlertCircle aria-hidden="true" /> {error}
            </div>
          )}

          <div className="adm-form-grid">
            <div className="adm-field adm-span-2">
              <label htmlFor="adm-p-name">Product name</label>
              <input
                id="adm-p-name"
                className="adm-input"
                type="text"
                placeholder="e.g. Olive Wrap Midi Dress or Heritage Chronograph"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                autoFocus
              />
            </div>

            <div className="adm-field">
              <label htmlFor="adm-p-type">Product type</label>
              <select
                id="adm-p-type"
                className="adm-select"
                value={form.typeId}
                onChange={(event) => handleTypeChange(event.target.value)}
              >
                {types.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name} · {VARIANT_MODES[type.variantMode]?.short || type.variantMode}
                  </option>
                ))}
              </select>
              <small className="adm-field-note">
                {selectedType
                  ? VARIANT_MODES[selectedType.variantMode]?.hint
                  : "Create a product type first."}
              </small>
            </div>

            {isStorefrontTenantId && (!isEdit || !product?.builtin) ? (
              <div className="adm-field">
                <label htmlFor="adm-p-source">Storefront collection</label>
                <select
                  id="adm-p-source"
                  className="adm-select"
                  value={form.source}
                  onChange={(event) => update("source", event.target.value)}
                >
                  {SOURCES.map((src) => (
                    <option key={src.key} value={src.key}>
                      {src.label}
                    </option>
                  ))}
                </select>
                <small className="adm-field-note">Which Velora collection page lists this product.</small>
              </div>
            ) : (
              <div className="adm-field">
                <label htmlFor="adm-p-badge">Badge (optional)</label>
                <input
                  id="adm-p-badge"
                  className="adm-input"
                  type="text"
                  placeholder="New, Bestseller, Festive…"
                  value={form.badge}
                  onChange={(event) => update("badge", event.target.value)}
                />
              </div>
            )}

            {isStorefrontTenantId && (!isEdit || !product?.builtin) && (
              <div className="adm-field">
                <label htmlFor="adm-p-badge">Badge (optional)</label>
                <input
                  id="adm-p-badge"
                  className="adm-input"
                  type="text"
                  placeholder="New, Bestseller, Festive…"
                  value={form.badge}
                  onChange={(event) => update("badge", event.target.value)}
                />
              </div>
            )}

            <div className="adm-field">
              <span className="adm-label">Product ID</span>
              <div className="adm-muted" style={{ fontSize: 13, padding: "10px 0" }}>
                {product?.uid || "Generated automatically"}
              </div>
            </div>

            <div className="adm-field adm-span-2">
              <label htmlFor="adm-p-desc">Description</label>
              <textarea
                id="adm-p-desc"
                className="adm-textarea"
                placeholder="Short description shown on the product card and in the cart."
                value={form.description}
                onChange={(event) => update("description", event.target.value)}
              />
            </div>

            <div className="adm-field adm-span-2">
              <label>Product image</label>
              <div className="adm-image-picker">
                <img
                  src={form.image || PLACEHOLDER_IMAGE}
                  alt="Preview"
                  onError={(event) => {
                    event.currentTarget.src = PLACEHOLDER_IMAGE;
                  }}
                />
                <div className="adm-image-picker-controls">
                  <label className="adm-file-btn">
                    <FiUpload aria-hidden="true" /> Upload image
                    <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} />
                  </label>
                  <input
                    className="adm-input"
                    type="text"
                    placeholder="…or paste an image URL"
                    value={form.image.startsWith("data:") ? "" : form.image}
                    onChange={(event) => update("image", event.target.value)}
                  />
                  <small>
                    {form.image.startsWith("data:")
                      ? "Uploaded image selected. Paste a URL to replace it."
                      : "PNG, JPG or WebP up to 1.5 MB, or any image URL."}
                  </small>
                </div>
              </div>
            </div>
          </div>

          {selectedType && (
            <div className="adm-form-section">
              <div className="adm-section-head">
                <h4>Pricing &amp; variants</h4>
                <p>{VARIANT_MODES[selectedType.variantMode]?.hint}</p>
              </div>

              {selectedType.variantMode === "simple" && (
                <div className="adm-form-grid">
                  <div className="adm-field">
                    <label htmlFor="adm-p-price">Price (₹)</label>
                    <input
                      id="adm-p-price"
                      className="adm-input"
                      type="number"
                      min="0"
                      step="1"
                      placeholder="e.g. 7999"
                      value={form.price}
                      onChange={(event) => update("price", event.target.value)}
                    />
                  </div>
                  <div className="adm-field">
                    <label htmlFor="adm-p-stock">Stock (optional)</label>
                    <input
                      id="adm-p-stock"
                      className="adm-input"
                      type="number"
                      min="0"
                      step="1"
                      placeholder="Leave blank if not tracked"
                      value={form.stock}
                      onChange={(event) => update("stock", event.target.value)}
                    />
                  </div>
                  <div className="adm-field">
                    <label htmlFor="adm-p-unit">Selling unit</label>
                    <select
                      id="adm-p-unit"
                      className="adm-select"
                      value={form.unit}
                      onChange={(event) => update("unit", event.target.value)}
                    >
                      {unitsForFamily(selectedType.unitFamily).map((unit) => (
                        <option key={unit.value} value={unit.value}>
                          {unit.label}
                        </option>
                      ))}
                    </select>
                    <small className="adm-field-note">
                      Units come from this product type ({selectedType.unitFamily}).
                    </small>
                  </div>
                </div>
              )}

              {selectedType.variantMode === "size" && (
                <>
                  <div className="adm-variant-list">
                    <div className="adm-variant-row adm-variant-row--head">
                      <span>Size</span>
                      <span>Price (₹)</span>
                      <span>Stock</span>
                      <span />
                    </div>
                    {variants.map((variant, index) => (
                      <div className="adm-variant-row" key={variant.id || index}>
                        <input
                          className="adm-input"
                          type="text"
                          value={variant.label}
                          placeholder="e.g. M"
                          aria-label={`Size label for row ${index + 1}`}
                          onChange={(event) => updateVariant(index, "label", event.target.value)}
                        />
                        <input
                          className="adm-input"
                          type="number"
                          min="0"
                          step="1"
                          value={variant.price}
                          placeholder="Price"
                          aria-label={`Price for ${variant.label || `size ${index + 1}`}`}
                          onChange={(event) => updateVariant(index, "price", event.target.value)}
                        />
                        <input
                          className="adm-input"
                          type="number"
                          min="0"
                          step="1"
                          value={variant.stock}
                          placeholder="Optional"
                          aria-label={`Stock for ${variant.label || `size ${index + 1}`}`}
                          onChange={(event) => updateVariant(index, "stock", event.target.value)}
                        />
                        <button
                          type="button"
                          className="adm-icon-btn"
                          onClick={() => removeVariant(index)}
                          aria-label={`Remove ${variant.label || `size ${index + 1}`}`}
                          title="Remove size"
                        >
                          <FiX aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                    <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={addSize}>
                      <FiPlus aria-hidden="true" /> Add size
                    </button>
                  </div>

                  {selectedType.sizeChart?.rows?.length > 0 && (
                    <div className="adm-chart-preview">
                      <div className="adm-chart-title">
                        Size chart from “{selectedType.name}” ·{" "}
                        {selectedType.sizeChart.unit === "cm" ? "centimetres" : "inches"}
                      </div>
                      <div className="adm-table-wrap">
                        <table className="adm-table adm-table--compact">
                          <thead>
                            <tr>
                              <th>Size</th>
                              {(selectedType.sizeChart.columns || []).map((column) => (
                                <th key={column.id} className="adm-num">
                                  {column.label}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {selectedType.sizeChart.rows.map((row) => (
                              <tr key={row.label}>
                                <td>{row.label}</td>
                                {(selectedType.sizeChart.columns || []).map((column) => (
                                  <td key={column.id} className="adm-num">
                                    {row.values?.[column.id] || "—"}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}

              {selectedType.variantMode === "unit" && (
                <div className="adm-variant-list">
                  <div className="adm-variant-row adm-variant-row--head">
                    <span>Pack option</span>
                    <span>Price (₹)</span>
                    <span>Stock</span>
                    <span />
                  </div>
                  {variants.map((variant, index) => (
                    <div className="adm-variant-row" key={variant.id || index}>
                      <div className="adm-variant-label">
                        <strong>{variant.label}</strong>
                        <small>
                          {variant.qty} {unitShort(selectedType.baseUnit)}
                        </small>
                      </div>
                      <input
                        className="adm-input"
                        type="number"
                        min="0"
                        step="1"
                        value={variant.price}
                        placeholder="Price"
                        aria-label={`Price for ${variant.label}`}
                        onChange={(event) => updateVariant(index, "price", event.target.value)}
                      />
                      <input
                        className="adm-input"
                        type="number"
                        min="0"
                        step="1"
                        value={variant.stock}
                        placeholder="Optional"
                        aria-label={`Stock for ${variant.label}`}
                        onChange={(event) => updateVariant(index, "stock", event.target.value)}
                      />
                      <span />
                    </div>
                  ))}
                  <small className="adm-field-note">
                    Pack options come from the “{selectedType.name}” type. Edit the type to add or rename
                    options — existing products keep their own prices and stock.
                  </small>
                </div>
              )}
            </div>
          )}

          {selectedType?.attributes?.length > 0 && (
            <div className="adm-form-section">
              <div className="adm-section-head">
                <h4>Attributes for {selectedType.name}</h4>
                <p>Only the fields defined by this product type are shown — other types never leak in.</p>
              </div>
              <div className="adm-form-grid">
                {selectedType.attributes.map((attr) => (
                  <div className="adm-field" key={attr.id}>
                    <label htmlFor={`adm-p-attr-${attr.id}`}>
                      {attr.label}
                      {attr.required ? " *" : ""}
                    </label>
                    {attr.inputType === "select" ? (
                      <select
                        id={`adm-p-attr-${attr.id}`}
                        className="adm-select"
                        value={attributes[attr.id] || ""}
                        onChange={(event) => updateAttribute(attr.id, event.target.value)}
                      >
                        <option value="">Select…</option>
                        {(attr.options || []).map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`adm-p-attr-${attr.id}`}
                        className="adm-input"
                        type={attr.inputType === "number" ? "number" : "text"}
                        value={attributes[attr.id] || ""}
                        placeholder={attr.inputType === "number" ? "Enter a number" : "Optional"}
                        onChange={(event) => updateAttribute(attr.id, event.target.value)}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="adm-modal-foot">
          <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="adm-btn adm-btn--primary" disabled={!types.length}>
            <FiCheckCircle aria-hidden="true" /> {isEdit ? "Save changes" : "Add product"}
          </button>
        </div>
      </form>
    </div>
  );
}

function ProductPrice({ product }) {
  if (product.variantMode === "simple") {
    return (
      <>
        <div style={{ fontWeight: 600 }}>{formatINR(product.price)}</div>
        <div className="adm-muted">per {unitShort(product.unit)}</div>
      </>
    );
  }
  const range =
    product.priceMax > product.priceMin
      ? `${formatINR(product.priceMin)} – ${formatINR(product.priceMax)}`
      : formatINR(product.priceMin);
  return (
    <>
      <div style={{ fontWeight: 600 }}>{range}</div>
      <div className="adm-muted">
        {product.variants.length} {product.variantMode === "size" ? "sizes" : "options"} · per{" "}
        {unitShort(product.unit)}
      </div>
    </>
  );
}

export default function Products() {
  const { tenantId, activeTenant, isPlatform } = useAdmin();
  const [catalog, setCatalog] = useState([]);
  const [types, setTypes] = useState([]);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const isStorefrontTenant = tenantId === STOREFRONT_TENANT_ID;

  const showToast = (message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3200);
  };

  const reload = () => {
    if (!tenantId) {
      setCatalog([]);
      setTypes([]);
      return;
    }
    setCatalog(getTenantCatalog(tenantId));
    setTypes(readTenantTypes(tenantId));
  };

  useEffect(() => {
    reload();
    setQuery("");
    setTypeFilter("all");
    setStatusFilter("all");
    setPage(1);
    setModal(null);
    setToast("");
  }, [tenantId]);

  useEffect(() => {
    const sync = () => reload();
    window.addEventListener(PRODUCTS_EVENT, sync);
    window.addEventListener(TYPES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PRODUCTS_EVENT, sync);
      window.removeEventListener(TYPES_EVENT, sync);
      window.removeEventListener("storage", sync);
      window.clearTimeout(toastTimer.current);
    };
  }, [tenantId]);

  useEffect(() => {
    if (searchParams.get("new") === "1" && tenantId && types.length) {
      setModal({ mode: "add", product: null });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, tenantId, types.length]);

  const stats = useMemo(() => {
    const hidden = catalog.filter((product) => product.hidden).length;
    const custom = catalog.filter((product) => !product.builtin).length;
    const edited = catalog.filter((product) => product.builtin && product.edited).length;
    return { total: catalog.length, hidden, custom, edited };
  }, [catalog]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((product) => {
      if (typeFilter !== "all" && product.typeId !== typeFilter) return false;
      if (statusFilter === "live" && product.hidden) return false;
      if (statusFilter === "hidden" && !product.hidden) return false;
      if (!q) return true;
      return [product.name, product.description, product.badge, product.typeName, product.category, product.uid]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [catalog, query, typeFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const paged = filtered.slice(start, start + PAGE_SIZE);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  if (!tenantId) {
    return <TenantRequired moduleName="Products" />;
  }

  const persist = (next) => {
    try {
      writeTenantProducts(tenantId, next);
      reload();
      return true;
    } catch {
      showToast("Storage is full. Try a smaller image or reset the catalogue.");
      return false;
    }
  };

  const handleSave = (values) => {
    const state = readTenantProducts(tenantId);
    const brand = isStorefrontTenant ? "VELORA | " : `${activeTenant?.name || "Store"} | `;
    const category =
      isStorefrontTenant && values.typeId === WATCH_TYPE_ID
        ? SOURCE_MAP[values.source]?.category || values.typeName
        : values.typeName;

    const stored = {
      typeId: values.typeId,
      name: values.name,
      description: values.description,
      image: values.image || PLACEHOLDER_IMAGE,
      badge: values.badge,
      unit: values.unit,
      unitFamily: values.unitFamily,
      variantMode: values.variantMode,
      price: values.price,
      stock: values.stock,
      variants: values.variants,
      attributes: values.attributes,
      ...(isStorefrontTenant ? { source: values.source, category } : { category }),
    };

    if (modal.mode === "add") {
      const uid = `p-${tenantId.slice(2)}-${Date.now().toString(36)}`;
      state.custom = [...state.custom, { uid, brand, hidden: false, ...stored }];
      if (persist(state)) {
        setModal(null);
        setQuery("");
        setTypeFilter("all");
        setStatusFilter("all");
        setPage(1);
        showToast(
          isStorefrontTenant
            ? "Product added — now live on the storefront"
            : "Product added to the tenant catalogue"
        );
      }
      return;
    }

    const uid = modal.product.uid;
    if (modal.product.builtin) {
      state.edits[uid] = {
        ...(state.edits[uid] || {}),
        ...stored,
      };
    } else {
      state.custom = state.custom.map((entry) =>
        entry.uid === uid ? { ...entry, ...stored } : entry
      );
    }
    if (persist(state)) {
      setModal(null);
      showToast(
        isStorefrontTenant ? "Product updated on the storefront" : "Product updated"
      );
    }
  };

  const toggleHidden = (product) => {
    const state = readTenantProducts(tenantId);
    if (product.builtin) {
      const current = { ...(state.edits[product.uid] || {}) };
      if (product.hidden) {
        delete current.hidden;
        if (Object.keys(current).length === 0) delete state.edits[product.uid];
        else state.edits[product.uid] = current;
      } else {
        state.edits[product.uid] = { ...current, hidden: true };
      }
    } else {
      state.custom = state.custom.map((entry) =>
        entry.uid === product.uid ? { ...entry, hidden: !product.hidden } : entry
      );
    }
    if (persist(state)) {
      const nowHidden = !product.hidden;
      showToast(
        isStorefrontTenant
          ? nowHidden
            ? "Product hidden from the storefront"
            : "Product restored to the storefront"
          : nowHidden
            ? "Product hidden from the catalogue"
            : "Product visible in the catalogue"
      );
    }
  };

  const deleteCustom = (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    const state = readTenantProducts(tenantId);
    state.custom = state.custom.filter((entry) => entry.uid !== product.uid);
    if (persist(state)) showToast("Product deleted");
  };

  const resetAll = () => {
    const message = isStorefrontTenant
      ? "Reset the catalogue? All edits, hidden products and custom products for Velora will be removed. Other tenants are not affected."
      : `Reset the catalogue for ${activeTenant?.name || "this tenant"}? All products saved for this tenant will be removed. Other tenants are not affected.`;
    if (!window.confirm(message)) return;
    if (persist({ edits: {}, custom: [] })) {
      showToast("Catalogue reset");
    }
  };

  const hasItems = catalog.length > 0;

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Product catalogue</h2>
          <p>
            {stats.total} {stats.total === 1 ? "product" : "products"} · {stats.hidden} hidden · {stats.custom} custom ·{" "}
            {stats.edited} edited
            {isPlatform ? " · platform viewing tenant scope" : ""}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="adm-btn adm-btn--ghost"
            onClick={resetAll}
            disabled={!hasItems}
            title="Remove product edits and custom products for this tenant"
          >
            <FiRotateCcw aria-hidden="true" /> Reset catalogue
          </button>
          <button
            type="button"
            className="adm-btn adm-btn--primary"
            onClick={() => setModal({ mode: "add", product: null })}
            disabled={!types.length}
            title={types.length ? "Add a product" : "Create a product type first"}
          >
            <FiPlus aria-hidden="true" /> Add product
          </button>
        </div>
      </div>

      <section className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-search">
            <FiSearch aria-hidden="true" />
            <input
              className="adm-input"
              type="search"
              placeholder="Search name, description, type…"
              aria-label="Search products"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            className="adm-select"
            aria-label="Filter by product type"
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All product types</option>
            {types.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
          <select
            className="adm-select"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All status</option>
            <option value="live">Live</option>
            <option value="hidden">Hidden</option>
          </select>
          <span className="adm-toolbar-meta">
            {filtered.length} {filtered.length === 1 ? "product" : "products"} found
          </span>
        </div>

        {!types.length && (
          <div className="adm-empty">
            <FiBox aria-hidden="true" />
            <strong>No product types yet</strong>
            <p>Create a product type (size chart, weight packs, units…) before adding products.</p>
          </div>
        )}

        {types.length > 0 && catalog.length === 0 && (
          <div className="adm-empty">
            <FiBox aria-hidden="true" />
            <strong>No products yet</strong>
            <p>
              {activeTenant?.name || "This tenant"} has product types ready — add the first product
              to start its catalogue.
            </p>
            <button
              type="button"
              className="adm-btn adm-btn--primary adm-btn--sm"
              style={{ marginTop: 8 }}
              onClick={() => setModal({ mode: "add", product: null })}
            >
              <FiPlus aria-hidden="true" /> Add product
            </button>
          </div>
        )}

        {types.length > 0 && catalog.length > 0 && filtered.length === 0 && (
          <div className="adm-empty">
            <FiBox aria-hidden="true" />
            <strong>No products match your filters</strong>
            <p>Try a different search or product type.</p>
            <button
              type="button"
              className="adm-btn adm-btn--ghost adm-btn--sm"
              style={{ marginTop: 8 }}
              onClick={() => {
                setQuery("");
                setTypeFilter("all");
                setStatusFilter("all");
                setPage(1);
              }}
            >
              <FiRefreshCw aria-hidden="true" /> Clear filters
            </button>
          </div>
        )}

        {types.length > 0 && filtered.length > 0 && (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="adm-col-optional">Product type</th>
                    <th className="adm-num">Price</th>
                    <th className="adm-col-optional adm-num">Stock</th>
                    <th>Status</th>
                    <th className="adm-num">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((product) => (
                    <tr key={product.uid}>
                      <td>
                        <div className="adm-product-cell">
                          <img
                            className="adm-thumb"
                            src={product.image}
                            alt=""
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.src = PLACEHOLDER_IMAGE;
                            }}
                          />
                          <div>
                            <div className="adm-product-name">
                              {product.name}
                              {!product.builtin && (
                                <span
                                  className="adm-badge-chip"
                                  style={{ marginLeft: 8, background: "#c9a24b", color: "#141414" }}
                                >
                                  Custom
                                </span>
                              )}
                              {product.builtin && product.edited && (
                                <span
                                  className="adm-badge-chip"
                                  style={{ marginLeft: 8, background: "#eef3f8", color: "#2f5d8a" }}
                                >
                                  Edited
                                </span>
                              )}
                            </div>
                            <div className="adm-product-desc" title={product.description}>
                              {product.description}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="adm-col-optional">
                        <span
                          className="adm-tag"
                          style={{
                            color: product.typeColor,
                            background: `${product.typeColor}1a`,
                          }}
                        >
                          {product.typeName}
                        </span>
                        {product.badge && (
                          <div style={{ marginTop: 5 }}>
                            <span className="adm-badge-chip">{product.badge}</span>
                          </div>
                        )}
                      </td>
                      <td className="adm-num">
                        <ProductPrice product={product} />
                      </td>
                      <td className="adm-col-optional adm-num">
                        {product.stock == null ? (
                          <span className="adm-muted">Not tracked</span>
                        ) : (
                          <span style={{ fontWeight: 600 }}>{product.stock}</span>
                        )}
                      </td>
                      <td>
                        <span className={`adm-pill adm-pill--${product.hidden ? "hidden" : "live"}`}>
                          {product.hidden ? "Hidden" : "Live"}
                        </span>
                      </td>
                      <td>
                        <div className="adm-actions">
                          <button
                            type="button"
                            className="adm-btn adm-btn--ghost adm-btn--sm"
                            onClick={() => setModal({ mode: "edit", product })}
                            title="Edit product"
                          >
                            <FiEdit2 aria-hidden="true" /> Edit
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn--ghost adm-btn--sm"
                            onClick={() => toggleHidden(product)}
                            title={product.hidden ? "Show in catalogue" : "Hide from catalogue"}
                          >
                            {product.hidden ? (
                              <>
                                <FiRefreshCw aria-hidden="true" /> Restore
                              </>
                            ) : (
                              <>
                                <FiEyeOff aria-hidden="true" /> Hide
                              </>
                            )}
                          </button>
                          {!product.builtin && (
                            <button
                              type="button"
                              className="adm-btn adm-btn--danger adm-btn--sm"
                              onClick={() => deleteCustom(product)}
                              title="Delete product"
                            >
                              <FiTrash2 aria-hidden="true" /> Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="adm-pagination">
              <p>
                Showing {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} of{" "}
                {filtered.length}
              </p>
              <div className="adm-page-btns">
                <button
                  type="button"
                  className="adm-page-btn"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  aria-label="Previous page"
                >
                  <FiChevronLeft aria-hidden="true" />
                </button>
                {pageNumbers(totalPages, currentPage).map((item) =>
                  typeof item === "number" ? (
                    <button
                      key={item}
                      type="button"
                      className={`adm-page-btn${item === currentPage ? " active" : ""}`}
                      onClick={() => setPage(item)}
                      aria-current={item === currentPage ? "page" : undefined}
                    >
                      {item}
                    </button>
                  ) : (
                    <span key={item} className="adm-muted" style={{ padding: "0 2px" }}>
                      …
                    </span>
                  )
                )}
                <button
                  type="button"
                  className="adm-page-btn"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  aria-label="Next page"
                >
                  <FiChevronRight aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {modal && (
        <ProductModal
          key={modal.product?.uid || `new-${tenantId}`}
          mode={modal.mode}
          product={modal.product}
          tenant={activeTenant || { id: tenantId, name: "Tenant" }}
          types={types}
          isStorefrontTenant={isStorefrontTenant}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}

      {toast && (
        <div className="adm-toast" role="status">
          <FiCheckCircle aria-hidden="true" /> {toast}
        </div>
      )}
    </div>
  );
}
