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
import {
  PLACEHOLDER_IMAGE,
  SOURCES,
  SOURCE_MAP,
  buildCatalog,
  formatINR,
} from "./adminStore";
import {
  readProductOverrides,
  writeProductOverrides,
} from "../utils/productOverrides";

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

function ProductModal({ mode, product, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    name: product?.name || "",
    source: product?.source || SOURCES[0].key,
    price: product ? String(product.price) : "",
    badge: product?.badge || "",
    description: product?.description || "",
    image: product?.image || "",
  }));
  const [error, setError] = useState("");
  const fileRef = useRef(null);
  const isEdit = mode === "edit";

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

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
    const name = form.name.trim();
    const price = Number(form.price);
    if (!name) {
      setError("Product name is required.");
      return;
    }
    if (form.price === "" || Number.isNaN(price) || price < 0) {
      setError("Enter a valid price (0 or more).");
      return;
    }
    onSave({
      name,
      source: form.source,
      price: Math.round(price * 100) / 100,
      badge: form.badge.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
    });
  };

  return (
    <div
      className="adm-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        className="adm-modal"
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
                  ? "Changes apply to this built-in product across the storefront."
                  : "Update this custom product."
                : "New products are added to the selected collection immediately."}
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
                placeholder="e.g. Velora Heritage Chronograph"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                autoFocus
              />
            </div>

            <div className="adm-field">
              <label htmlFor="adm-p-source">Collection</label>
              <select
                id="adm-p-source"
                className="adm-select"
                value={form.source}
                onChange={(event) => update("source", event.target.value)}
                disabled={isEdit && product.builtin}
              >
                {SOURCES.map((src) => (
                  <option key={src.key} value={src.key}>
                    {src.label}
                  </option>
                ))}
              </select>
            </div>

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
              <label htmlFor="adm-p-badge">Badge (optional)</label>
              <input
                id="adm-p-badge"
                className="adm-input"
                type="text"
                placeholder="New, Popular, Bestseller…"
                value={form.badge}
                onChange={(event) => update("badge", event.target.value)}
              />
            </div>

            <div className="adm-field" style={{ justifyContent: "flex-end" }}>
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
        </div>

        <div className="adm-modal-foot">
          <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="adm-btn adm-btn--primary">
            <FiCheckCircle aria-hidden="true" /> {isEdit ? "Save changes" : "Add product"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Products() {
  const [catalog, setCatalog] = useState(() => buildCatalog());
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const reload = () => setCatalog(buildCatalog());

  const showToast = (message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2400);
  };

  useEffect(() => {
    const sync = () => reload();
    window.addEventListener("veloraProductsUpdated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("veloraProductsUpdated", sync);
      window.removeEventListener("storage", sync);
      window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setModal({ mode: "add", product: null });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const stats = useMemo(() => {
    const hidden = catalog.filter((p) => p.hidden).length;
    const custom = catalog.filter((p) => !p.builtin).length;
    const edited = catalog.filter((p) => p.builtin && p.edited).length;
    return { total: catalog.length, hidden, custom, edited };
  }, [catalog]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((p) => {
      if (sourceFilter !== "all" && p.source !== sourceFilter) return false;
      if (statusFilter === "live" && p.hidden) return false;
      if (statusFilter === "hidden" && !p.hidden) return false;
      if (!q) return true;
      return [p.name, p.description, p.badge, p.category, p.uid]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [catalog, query, sourceFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const paged = filtered.slice(start, start + PAGE_SIZE);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const persist = (next) => {
    try {
      writeProductOverrides(next);
      reload();
      return true;
    } catch {
      showToast("Storage is full. Try a smaller image or reset demo data.");
      return false;
    }
  };

  const handleSave = (values) => {
    const state = readProductOverrides();

    if (modal.mode === "add") {
      const uid = `custom-${Date.now().toString(36)}`;
      state.custom = [
        ...state.custom,
        {
          uid,
          source: values.source,
          brand: "VELORA | ",
          name: values.name,
          category: SOURCE_MAP[values.source]?.category || values.source,
          description: values.description,
          price: values.price,
          badge: values.badge,
          image: values.image || PLACEHOLDER_IMAGE,
        },
      ];
      if (persist(state)) {
        setModal(null);
        setQuery("");
        setSourceFilter("all");
        setStatusFilter("all");
        setPage(1);
        showToast("Product added — now live on the storefront");
      }
      return;
    }

    const uid = modal.product.uid;
    if (modal.product.builtin) {
      state.edits[uid] = {
        ...(state.edits[uid] || {}),
        name: values.name,
        description: values.description,
        price: values.price,
        badge: values.badge,
        image: values.image,
      };
    } else {
      state.custom = state.custom.map((entry) =>
        entry.uid === uid
          ? {
              ...entry,
              source: values.source,
              category: SOURCE_MAP[values.source]?.category || values.source,
              name: values.name,
              description: values.description,
              price: values.price,
              badge: values.badge,
              image: values.image,
            }
          : entry
      );
    }
    if (persist(state)) {
      setModal(null);
      showToast("Product updated on the storefront");
    }
  };

  const toggleHidden = (product) => {
    const state = readProductOverrides();
    const current = { ...(state.edits[product.uid] || {}) };
    if (product.hidden) {
      delete current.hidden;
      if (Object.keys(current).length === 0) delete state.edits[product.uid];
      else state.edits[product.uid] = current;
      if (persist(state)) showToast("Product restored to the storefront");
    } else {
      state.edits[product.uid] = { ...current, hidden: true };
      if (persist(state)) showToast("Product hidden from the storefront");
    }
  };

  const deleteCustom = (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    const state = readProductOverrides();
    state.custom = state.custom.filter((entry) => entry.uid !== product.uid);
    if (persist(state)) showToast("Custom product deleted");
  };

  const resetAll = () => {
    if (
      !window.confirm(
        "Reset the catalogue? All edits, hidden products and custom products will be removed."
      )
    ) {
      return;
    }
    if (persist({ edits: {}, custom: [] })) {
      showToast("Catalogue reset to the original Velora collection");
    }
  };

  const hasOverrides = stats.hidden > 0 || stats.custom > 0 || stats.edited > 0;

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Product catalogue</h2>
          <p>
            {stats.total} products · {stats.hidden} hidden · {stats.custom} custom ·{" "}
            {stats.edited} edited
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="adm-btn adm-btn--ghost"
            onClick={resetAll}
            disabled={!hasOverrides}
            title="Remove all product edits and custom products"
          >
            <FiRotateCcw aria-hidden="true" /> Reset catalogue
          </button>
          <button
            type="button"
            className="adm-btn adm-btn--primary"
            onClick={() => setModal({ mode: "add", product: null })}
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
              placeholder="Search name, description, badge…"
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
            aria-label="Filter by collection"
            value={sourceFilter}
            onChange={(event) => {
              setSourceFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All collections</option>
            {SOURCES.map((src) => (
              <option key={src.key} value={src.key}>
                {src.label}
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
            <option value="live">Live on store</option>
            <option value="hidden">Hidden</option>
          </select>
          <span className="adm-toolbar-meta">
            {filtered.length} {filtered.length === 1 ? "product" : "products"} found
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="adm-empty">
            <FiBox aria-hidden="true" />
            <strong>No products match your filters</strong>
            <p>Try a different search or collection.</p>
            <button
              type="button"
              className="adm-btn adm-btn--ghost adm-btn--sm"
              style={{ marginTop: 8 }}
              onClick={() => {
                setQuery("");
                setSourceFilter("all");
                setStatusFilter("all");
                setPage(1);
              }}
            >
              <FiRefreshCw aria-hidden="true" /> Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="adm-col-optional">Collection</th>
                    <th className="adm-num">Price</th>
                    <th className="adm-col-optional">Badge</th>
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
                            color: product.color,
                            background: `${product.color}1a`,
                          }}
                        >
                          {product.sourceLabel}
                        </span>
                      </td>
                      <td className="adm-num" style={{ fontWeight: 600 }}>
                        {formatINR(product.price)}
                      </td>
                      <td className="adm-col-optional">
                        {product.badge ? (
                          <span className="adm-badge-chip">{product.badge}</span>
                        ) : (
                          <span className="adm-muted">—</span>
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
                          {product.builtin ? (
                            <button
                              type="button"
                              className="adm-btn adm-btn--ghost adm-btn--sm"
                              onClick={() => toggleHidden(product)}
                              title={
                                product.hidden ? "Restore to storefront" : "Hide from storefront"
                              }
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
                          ) : (
                            <button
                              type="button"
                              className="adm-btn adm-btn--danger adm-btn--sm"
                              onClick={() => deleteCustom(product)}
                              title="Delete custom product"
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
          key={modal.product?.uid || "new"}
          mode={modal.mode}
          product={modal.product}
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
