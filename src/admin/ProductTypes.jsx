import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiCopy,
  FiEdit2,
  FiInfo,
  FiLock,
  FiPlus,
  FiSliders,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import "./admin.css";
import { useAdmin } from "./AdminContext";
import TenantRequired from "./TenantRequired";
import {
  ATTRIBUTE_TYPES,
  SIZE_CHART_UNITS,
  UNIT_FAMILIES,
  VARIANT_MODES,
  familyLabel,
  unitsForFamily,
  unitShort,
} from "./lib/units";
import { TEMPLATES, TEMPLATE_MAP, cloneTemplate, uid } from "./lib/templates";
import {
  TYPES_EVENT,
  deleteTenantType,
  getTenantCatalog,
  readTenantTypes,
  upsertTenantType,
} from "./lib/tenantStore";
import { STOREFRONT_TENANT_ID, tenantKey } from "../utils/tenantKeys";

const COLOR_PRESETS = ["#8a6424", "#b06a7a", "#2f7a45", "#3b5f9e", "#5b3e8e", "#a8552e", "#1f6b58", "#2f5d8a"];

const blankForm = () => ({
  templateKey: null,
  name: "",
  description: "",
  color: "#8a6424",
  unitFamily: "count",
  baseUnit: "piece",
  variantMode: "simple",
  attributes: [],
  unitOptions: [],
  sizeChart: null,
});

const makeAttr = (attr = {}) => ({
  id: attr.id || uid("attr"),
  label: attr.label || "",
  inputType: attr.inputType || "text",
  optionsText: (attr.options || []).join(", "),
  required: !!attr.required,
});

const defaultSizeChart = () => ({
  unit: "in",
  columns: [{ id: uid("col"), label: "Chest" }],
  rows: ["S", "M", "L"].map((label) => ({ label, values: {} })),
});

const defaultUnitOptions = (baseUnit) => [
  { id: uid("uo"), label: `1 ${unitShort(baseUnit)}`, qty: "1" },
];

function formFromType(type) {
  return {
    templateKey: type.templateKey || null,
    name: type.name || "",
    description: type.description || "",
    color: type.color || "#8a6424",
    unitFamily: type.unitFamily || "count",
    baseUnit: type.baseUnit || "piece",
    variantMode: type.variantMode || "simple",
    attributes: (type.attributes || []).map(makeAttr),
    unitOptions: (type.unitOptions || []).map((option) => ({
      id: option.id || uid("uo"),
      label: option.label || "",
      qty: option.qty != null ? String(option.qty) : "",
    })),
    sizeChart: type.sizeChart
      ? {
          unit: type.sizeChart.unit || "in",
          columns: (type.sizeChart.columns || []).map((column) => ({
            id: column.id || uid("col"),
            label: column.label || "",
          })),
          rows: (type.sizeChart.rows || []).map((row) => ({
            label: row.label || "",
            values: { ...(row.values || {}) },
          })),
        }
      : null,
  };
}

function formFromTemplate(tpl) {
  const cloned = cloneTemplate(tpl, "", {});
  return formFromType(cloned);
}

function buildPayload(form) {
  const payload = {
    id: form.id,
    templateKey: form.templateKey,
    name: form.name,
    description: form.description,
    color: form.color,
    unitFamily: form.unitFamily,
    baseUnit: form.baseUnit,
    variantMode: form.variantMode,
    attributes: form.attributes.map((attr) => ({
      id: attr.id,
      label: attr.label,
      inputType: attr.inputType,
      required: attr.required,
      ...(attr.inputType === "select"
        ? { options: String(attr.optionsText || "").split(",").map((item) => item.trim()).filter(Boolean) }
        : {}),
    })),
    unitOptions: [],
    sizeChart: null,
  };

  if (form.variantMode === "unit") {
    payload.unitOptions = form.unitOptions.map((option) => ({
      id: option.id,
      label: option.label,
      qty: option.qty === "" ? NaN : Number(option.qty),
    }));
  }

  if (form.variantMode === "size") {
    const chart = form.sizeChart || defaultSizeChart();
    payload.sizeChart = {
      unit: chart.unit,
      columns: chart.columns.map((column) => ({ id: column.id, label: column.label })),
      rows: chart.rows.map((row) => ({
        label: row.label,
        values: { ...(row.values || {}) },
      })),
    };
  }

  return payload;
}

// ------------------------------------------------------------------ type modal
function TypeModal({ mode, type, tenantId, tenantName, productCount, onClose, onSave }) {
  const [form, setForm] = useState(() => {
    if (mode === "edit" && type) return formFromType(type);
    return blankForm();
  });
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const locked = mode === "edit" && !!type && (type.isSystem || productCount > 0);

  const set = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const applyTemplate = (key) => {
    if (key === "blank") {
      setForm({ ...blankForm(), templateKey: null });
      setError("");
      return;
    }
    const tpl = TEMPLATE_MAP[key];
    if (!tpl) return;
    setForm(formFromTemplate(tpl));
    setError("");
  };

  const handleFamilyChange = (family) => {
    const first = unitsForFamily(family)[0]?.value || "";
    setForm((prev) => ({
      ...prev,
      unitFamily: family,
      baseUnit: first,
      unitOptions:
        prev.variantMode === "unit" && prev.unitOptions.length === 0
          ? defaultUnitOptions(first)
          : prev.unitOptions,
    }));
  };

  const handleModeChange = (variantMode) => {
    setForm((prev) => ({
      ...prev,
      variantMode,
      unitOptions:
        variantMode === "unit" && prev.unitOptions.length === 0
          ? defaultUnitOptions(prev.baseUnit)
          : prev.unitOptions,
      sizeChart:
        variantMode === "size" && !prev.sizeChart ? defaultSizeChart() : prev.sizeChart,
    }));
  };

  // ---- attributes
  const addAttr = () =>
    setForm((prev) => ({ ...prev, attributes: [...prev.attributes, makeAttr()] }));
  const updateAttr = (index, field, value) =>
    setForm((prev) => ({
      ...prev,
      attributes: prev.attributes.map((attr, i) => (i === index ? { ...attr, [field]: value } : attr)),
    }));
  const removeAttr = (index) =>
    setForm((prev) => ({ ...prev, attributes: prev.attributes.filter((_, i) => i !== index) }));

  // ---- unit options
  const addUnitOption = () =>
    setForm((prev) => ({
      ...prev,
      unitOptions: [...prev.unitOptions, { id: uid("uo"), label: "", qty: "" }],
    }));
  const updateUnitOption = (index, field, value) =>
    setForm((prev) => ({
      ...prev,
      unitOptions: prev.unitOptions.map((option, i) =>
        i === index ? { ...option, [field]: value } : option
      ),
    }));
  const removeUnitOption = (index) =>
    setForm((prev) => ({
      ...prev,
      unitOptions: prev.unitOptions.filter((_, i) => i !== index),
    }));

  // ---- size chart
  const ensureChart = () => form.sizeChart || defaultSizeChart();
  const updateChart = (patch) => setForm((prev) => ({ ...prev, sizeChart: { ...ensureChart(), ...patch } }));
  const addColumn = () =>
    setForm((prev) => {
      const chart = prev.sizeChart || defaultSizeChart();
      return {
        ...prev,
        sizeChart: { ...chart, columns: [...chart.columns, { id: uid("col"), label: "" }] },
      };
    });
  const updateColumn = (colId, label) =>
    setForm((prev) => {
      const chart = prev.sizeChart || defaultSizeChart();
      return {
        ...prev,
        sizeChart: {
          ...chart,
          columns: chart.columns.map((column) => (column.id === colId ? { ...column, label } : column)),
        },
      };
    });
  const removeColumn = (colId) =>
    setForm((prev) => {
      const chart = prev.sizeChart || defaultSizeChart();
      const rows = chart.rows.map((row) => {
        const values = { ...(row.values || {}) };
        delete values[colId];
        return { ...row, values };
      });
      return { ...prev, sizeChart: { ...chart, columns: chart.columns.filter((c) => c.id !== colId), rows } };
    });
  const addSizeRow = () =>
    setForm((prev) => {
      const chart = prev.sizeChart || defaultSizeChart();
      return { ...prev, sizeChart: { ...chart, rows: [...chart.rows, { label: "", values: {} }] } };
    });
  const updateSizeRow = (index, label) =>
    setForm((prev) => {
      const chart = prev.sizeChart || defaultSizeChart();
      return {
        ...prev,
        sizeChart: { ...chart, rows: chart.rows.map((row, i) => (i === index ? { ...row, label } : row)) },
      };
    });
  const updateSizeValue = (index, colId, value) =>
    setForm((prev) => {
      const chart = prev.sizeChart || defaultSizeChart();
      return {
        ...prev,
        sizeChart: {
          ...chart,
          rows: chart.rows.map((row, i) =>
            i === index ? { ...row, values: { ...(row.values || {}), [colId]: value } } : row
          ),
        },
      };
    });
  const removeSizeRow = (index) =>
    setForm((prev) => {
      const chart = prev.sizeChart || defaultSizeChart();
      return { ...prev, sizeChart: { ...chart, rows: chart.rows.filter((_, i) => i !== index) } };
    });

  const handleSubmit = (event) => {
    event.preventDefault();
    const payload = buildPayload(form);
    if (mode === "edit" && type) payload.id = type.id;
    const result = onSave(payload);
    if (!result.ok) {
      setError(result.error || "Could not save the product type.");
      return;
    }
    onClose();
  };

  const chart = form.sizeChart;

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
        aria-labelledby="adm-type-modal-title"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="adm-modal-head">
          <div>
            <h3 id="adm-type-modal-title">
              {mode === "edit" ? `Edit product type` : mode === "copy" ? "Duplicate product type" : "New product type"}
            </h3>
            <p>
              Saved only to {tenantName}. Product types define how products are priced, stocked and
              described for this tenant.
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

          {mode !== "edit" && (
            <div className="adm-form-section" style={{ marginTop: 0 }}>
              <div className="adm-section-head">
                <h4>Start from a template</h4>
                <p>Optional — a copy is created for this tenant, so later edits never touch the template.</p>
              </div>
              <div className="adm-template-grid">
                <button
                  type="button"
                  className={`adm-template-card${form.templateKey == null && !form.name && !form.attributes.length ? " active" : ""}`}
                  onClick={() => applyTemplate("blank")}
                >
                  <strong>Blank type</strong>
                  <span>Start from scratch</span>
                </button>
                {TEMPLATES.map((tpl) => (
                  <button
                    type="button"
                    key={tpl.key}
                    className={`adm-template-card${form.templateKey === tpl.key ? " active" : ""}`}
                    onClick={() => applyTemplate(tpl.key)}
                  >
                    <strong>
                      <span className="adm-dot" style={{ background: tpl.color }} /> {tpl.name}
                    </strong>
                    <span>{VARIANT_MODES[tpl.variantMode]?.short} · {familyLabel(tpl.unitFamily)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="adm-form-grid">
            <div className="adm-field adm-span-2">
              <label htmlFor="adm-t-name">Type name</label>
              <input
                id="adm-t-name"
                className="adm-input"
                type="text"
                placeholder="e.g. Dresses & Apparel, Spices & Staples, Handloom Fabrics"
                value={form.name}
                onChange={(event) => set("name", event.target.value)}
                autoFocus
              />
            </div>

            <div className="adm-field adm-span-2">
              <label htmlFor="adm-t-desc">Description</label>
              <input
                id="adm-t-desc"
                className="adm-input"
                type="text"
                placeholder="Short explanation shown when picking this type for a product."
                value={form.description}
                onChange={(event) => set("description", event.target.value)}
              />
            </div>

            <div className="adm-field">
              <label htmlFor="adm-t-color">Accent colour</label>
              <div className="adm-color-row">
                <input
                  id="adm-t-color"
                  className="adm-color-input"
                  type="color"
                  value={form.color}
                  onChange={(event) => set("color", event.target.value)}
                />
                <div className="adm-swatches">
                  {COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`adm-swatch${form.color.toLowerCase() === color ? " active" : ""}`}
                      style={{ background: color }}
                      onClick={() => set("color", color)}
                      aria-label={`Use colour ${color}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="adm-field">
              <span className="adm-label">Type ID</span>
              <div className="adm-muted" style={{ fontSize: 13, padding: "10px 0" }}>
                {mode === "edit" && type ? type.id : "Generated automatically for this tenant"}
              </div>
            </div>
          </div>

          <div className="adm-form-section">
            <div className="adm-section-head">
              <h4>Pricing structure</h4>
              <p>
                How every product of this type is priced. This locks once a product uses the type.
              </p>
            </div>
            {locked && (
              <div className="adm-note" style={{ marginBottom: 12 }}>
                <FiLock aria-hidden="true" />
                <span>
                  {type?.isSystem
                    ? "This is a system type — its pricing structure is fixed so existing products keep working."
                    : `Used by ${productCount} product${productCount === 1 ? "" : "s"} — unit family, base unit and pricing mode are locked. Attributes and options can still be edited.`}
                </span>
              </div>
            )}
            <div className="adm-form-grid">
              <div className="adm-field">
                <label htmlFor="adm-t-family">Unit family</label>
                <select
                  id="adm-t-family"
                  className="adm-select"
                  value={form.unitFamily}
                  disabled={locked}
                  onChange={(event) => handleFamilyChange(event.target.value)}
                >
                  {Object.entries(UNIT_FAMILIES).map(([key, family]) => (
                    <option key={key} value={key}>
                      {family.label}
                    </option>
                  ))}
                </select>
                <small className="adm-field-note">{UNIT_FAMILIES[form.unitFamily]?.hint}</small>
              </div>

              <div className="adm-field">
                <label htmlFor="adm-t-base">Base unit</label>
                <select
                  id="adm-t-base"
                  className="adm-select"
                  value={form.baseUnit}
                  disabled={locked}
                  onChange={(event) => set("baseUnit", event.target.value)}
                >
                  {unitsForFamily(form.unitFamily).map((unit) => (
                    <option key={unit.value} value={unit.value}>
                      {unit.label}
                    </option>
                  ))}
                </select>
                <small className="adm-field-note">
                  Prices and pack quantities are expressed in this unit.
                </small>
              </div>

              <div className="adm-field adm-span-2">
                <span className="adm-label">Pricing mode</span>
                <div className="adm-mode-grid">
                  {Object.entries(VARIANT_MODES).map(([key, mode]) => (
                    <label
                      key={key}
                      className={`adm-mode-card${form.variantMode === key ? " active" : ""}${locked ? " disabled" : ""}`}
                    >
                      <input
                        type="radio"
                        name="adm-type-mode"
                        value={key}
                        checked={form.variantMode === key}
                        disabled={locked}
                        onChange={() => handleModeChange(key)}
                      />
                      <strong>{mode.label}</strong>
                      <span>{mode.hint}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {form.variantMode === "size" && chart && (
              <div className="adm-subsection">
                <div className="adm-subsection-head">
                  <div>
                    <h5>Size chart</h5>
                    <p>Measurement table shown on product forms and on the storefront sizing guide.</p>
                  </div>
                  <label className="adm-inline-field">
                    <span>Measurements in</span>
                    <select
                      className="adm-select adm-select--sm"
                      value={chart.unit}
                      onChange={(event) => updateChart({ unit: event.target.value })}
                    >
                      {SIZE_CHART_UNITS.map((unit) => (
                        <option key={unit.value} value={unit.value}>
                          {unit.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="adm-chart-editor-wrap">
                  <table className="adm-table adm-table--compact adm-chart-editor">
                    <thead>
                      <tr>
                        <th>Size</th>
                        {chart.columns.map((column) => (
                          <th key={column.id}>
                            <div className="adm-col-edit">
                              <input
                                className="adm-input adm-input--sm"
                                type="text"
                                value={column.label}
                                placeholder="e.g. Bust"
                                aria-label="Size chart column label"
                                onChange={(event) => updateColumn(column.id, event.target.value)}
                              />
                              <button
                                type="button"
                                className="adm-icon-btn"
                                onClick={() => removeColumn(column.id)}
                                title="Remove column"
                                aria-label={`Remove column ${column.label || ""}`}
                              >
                                <FiX aria-hidden="true" />
                              </button>
                            </div>
                          </th>
                        ))}
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {chart.rows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          <td>
                            <input
                              className="adm-input adm-input--sm"
                              type="text"
                              value={row.label}
                              placeholder="S"
                              aria-label={`Size label for row ${rowIndex + 1}`}
                              onChange={(event) => updateSizeRow(rowIndex, event.target.value)}
                            />
                          </td>
                          {chart.columns.map((column) => (
                            <td key={column.id}>
                              <input
                                className="adm-input adm-input--sm"
                                type="text"
                                value={row.values?.[column.id] || ""}
                                placeholder="—"
                                aria-label={`${column.label || "Value"} for ${row.label || `row ${rowIndex + 1}`}`}
                                onChange={(event) => updateSizeValue(rowIndex, column.id, event.target.value)}
                              />
                            </td>
                          ))}
                          <td>
                            <button
                              type="button"
                              className="adm-icon-btn"
                              onClick={() => removeSizeRow(rowIndex)}
                              title="Remove size"
                              aria-label={`Remove size ${row.label || rowIndex + 1}`}
                            >
                              <FiX aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={addSizeRow}>
                    <FiPlus aria-hidden="true" /> Add size row
                  </button>
                  <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={addColumn}>
                    <FiPlus aria-hidden="true" /> Add measurement column
                  </button>
                </div>
              </div>
            )}

            {form.variantMode === "unit" && (
              <div className="adm-subsection">
                <div className="adm-subsection-head">
                  <div>
                    <h5>Unit / pack options</h5>
                    <p>
                      Quantities are in <strong>{unitShort(form.baseUnit)}</strong>. Each product of
                      this type gets these options to price and stock.
                    </p>
                  </div>
                  <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={addUnitOption}>
                    <FiPlus aria-hidden="true" /> Add option
                  </button>
                </div>
                {form.unitOptions.length === 0 ? (
                  <p className="adm-muted" style={{ fontSize: 13 }}>
                    No pack options yet — add at least one (for example 250 g, 500 g, 1 kg).
                  </p>
                ) : (
                  <div className="adm-variant-list">
                    <div className="adm-variant-row adm-variant-row--unit adm-variant-row--head">
                      <span>Label</span>
                      <span>Quantity ({unitShort(form.baseUnit)})</span>
                      <span />
                    </div>
                    {form.unitOptions.map((option, index) => (
                      <div className="adm-variant-row adm-variant-row--unit" key={option.id}>
                        <input
                          className="adm-input"
                          type="text"
                          value={option.label}
                          placeholder="e.g. 500 g, 1 kg, 2 metres"
                          aria-label={`Pack option label ${index + 1}`}
                          onChange={(event) => updateUnitOption(index, "label", event.target.value)}
                        />
                        <input
                          className="adm-input"
                          type="number"
                          min="0"
                          step="any"
                          value={option.qty}
                          placeholder={`Qty in ${unitShort(form.baseUnit)}`}
                          aria-label={`Quantity for pack option ${index + 1}`}
                          onChange={(event) => updateUnitOption(index, "qty", event.target.value)}
                        />
                        <button
                          type="button"
                          className="adm-icon-btn"
                          onClick={() => removeUnitOption(index)}
                          title="Remove option"
                          aria-label={`Remove pack option ${option.label || index + 1}`}
                        >
                          <FiX aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="adm-form-section">
            <div className="adm-section-head">
              <h4>Attributes</h4>
              <p>
                Extra fields shown only on products of this type (fabric, shelf life, dial colour…).
              </p>
            </div>
            {form.attributes.length === 0 ? (
              <p className="adm-muted" style={{ fontSize: 13, marginBottom: 10 }}>
                No attributes yet. This type will only ask for the standard fields.
              </p>
            ) : (
              <div className="adm-attr-list">
                {form.attributes.map((attr, index) => (
                  <div className="adm-attr-row" key={attr.id}>
                    <input
                      className="adm-input"
                      type="text"
                      value={attr.label}
                      placeholder="Label, e.g. Fabric"
                      aria-label={`Attribute label ${index + 1}`}
                      onChange={(event) => updateAttr(index, "label", event.target.value)}
                    />
                    <select
                      className="adm-select"
                      value={attr.inputType}
                      aria-label={`Attribute input type ${index + 1}`}
                      onChange={(event) => updateAttr(index, "inputType", event.target.value)}
                    >
                      {ATTRIBUTE_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                    {attr.inputType === "select" ? (
                      <input
                        className="adm-input"
                        type="text"
                        value={attr.optionsText}
                        placeholder="Options, comma separated: Cotton, Linen, Silk"
                        aria-label={`Options for attribute ${index + 1}`}
                        onChange={(event) => updateAttr(index, "optionsText", event.target.value)}
                      />
                    ) : (
                      <span className="adm-muted" style={{ fontSize: 12.5, alignSelf: "center" }}>
                        {attr.inputType === "number" ? "Numeric value" : "Free text value"}
                      </span>
                    )}
                    <label className="adm-check">
                      <input
                        type="checkbox"
                        checked={attr.required}
                        onChange={(event) => updateAttr(index, "required", event.target.checked)}
                      />
                      <span>Required</span>
                    </label>
                    <button
                      type="button"
                      className="adm-icon-btn"
                      onClick={() => removeAttr(index)}
                      title="Remove attribute"
                      aria-label={`Remove attribute ${attr.label || index + 1}`}
                    >
                      <FiTrash2 aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button type="button" className="adm-btn adm-btn--ghost adm-btn--sm" onClick={addAttr}>
              <FiPlus aria-hidden="true" /> Add attribute
            </button>
          </div>
        </div>

        <div className="adm-modal-foot">
          <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="adm-btn adm-btn--primary">
            <FiCheckCircle aria-hidden="true" />{" "}
            {mode === "edit" ? "Save type" : mode === "copy" ? "Create copy" : "Create product type"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ------------------------------------------------------------------ mini chart preview
function MiniSizeChart({ chart }) {
  if (!chart || !chart.rows?.length) return null;
  return (
    <div className="adm-table-wrap" style={{ marginTop: 10 }}>
      <table className="adm-table adm-table--compact">
        <thead>
          <tr>
            <th>Size</th>
            {(chart.columns || []).map((column) => (
              <th key={column.id} className="adm-num">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.rows.slice(0, 6).map((row, index) => (
            <tr key={`${row.label}-${index}`}>
              <td>{row.label}</td>
              {(chart.columns || []).map((column) => (
                <td key={column.id} className="adm-num">
                  {row.values?.[column.id] || "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ------------------------------------------------------------------ page
export default function ProductTypes() {
  const { tenantId, activeTenant, isPlatform } = useAdmin();
  const [types, setTypes] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  const storeName = activeTenant?.name || "this tenant";

  const reload = () => {
    if (!tenantId) {
      setTypes([]);
      setCatalog([]);
      return;
    }
    setTypes(readTenantTypes(tenantId));
    setCatalog(getTenantCatalog(tenantId));
  };

  useEffect(() => {
    reload();
    setModal(null);
    window.addEventListener(TYPES_EVENT, reload);
    window.addEventListener("veloraProductsUpdated", reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener(TYPES_EVENT, reload);
      window.removeEventListener("veloraProductsUpdated", reload);
      window.removeEventListener("storage", reload);
    };
  }, [tenantId]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const showToast = (message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2600);
  };

  const counts = useMemo(() => {
    const map = {};
    catalog.forEach((product) => {
      map[product.typeId] = (map[product.typeId] || 0) + 1;
    });
    return map;
  }, [catalog]);

  if (!tenantId) {
    return <TenantRequired moduleName="Product types" />;
  }

  const handleSave = (payload) => {
    const result = upsertTenantType(tenantId, payload);
    if (result.ok) {
      showToast(modal?.mode === "edit" ? "Product type updated" : "Product type created");
    }
    return result;
  };

  const handleDelete = (type) => {
    const used = counts[type.id] || 0;
    const message = used
      ? `"${type.name}" is used by ${used} product${used === 1 ? "" : "s"} and cannot be deleted until those products are moved or removed.`
      : `Delete the product type "${type.name}" from ${storeName}? This cannot be undone.`;
    if (used) {
      showToast(message);
      return;
    }
    if (!window.confirm(message)) return;
    const result = deleteTenantType(tenantId, type.id);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    showToast("Product type deleted");
  };

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Product types</h2>
          <p>
            {types.length} type{types.length === 1 ? "" : "s"} for {storeName}. Each type carries its
            own unit family, pricing mode and attributes, so one tenant can sell watches, apparel,
            spices and fabric without conflicts.
            {isPlatform ? " Platform admin viewing this tenant scope." : ""}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="adm-btn adm-btn--primary"
            onClick={() => setModal({ mode: "add", type: null })}
          >
            <FiPlus aria-hidden="true" /> Add product type
          </button>
        </div>
      </div>

      {types.length === 0 ? (
        <section className="adm-card">
          <div className="adm-empty">
            <FiSliders aria-hidden="true" />
            <strong>No product types yet</strong>
            <p>
              Create a product type to define units, variants and attributes. Products can only be
              added once this tenant has at least one type.
            </p>
            <button
              type="button"
              className="adm-btn adm-btn--primary adm-btn--sm"
              style={{ marginTop: 10 }}
              onClick={() => setModal({ mode: "add", type: null })}
            >
              <FiPlus aria-hidden="true" /> Add product type
            </button>
          </div>
        </section>
      ) : (
        <div className="adm-type-grid">
          {types.map((type) => {
            const used = counts[type.id] || 0;
            const mode = VARIANT_MODES[type.variantMode] || VARIANT_MODES.simple;
            const structuralLocked = type.isSystem || used > 0;
            return (
              <article className="adm-card adm-type-card" key={type.id}>
                <div className="adm-type-card-head">
                  <span
                    className="adm-type-glyph"
                    style={{ background: `${type.color}1f`, color: type.color }}
                  >
                    {type.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="adm-type-card-title">
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <h3>{type.name}</h3>
                      {type.isSystem && (
                        <span className="adm-badge-chip" style={{ background: "#f0ece4", color: "#6b665e" }}>
                          <FiLock aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: 4 }} />
                          System
                        </span>
                      )}
                      {type.templateKey && !type.isSystem && (
                        <span className="adm-badge-chip">{type.templateKey}</span>
                      )}
                    </div>
                    <p>{type.description || "No description"}</p>
                  </div>
                </div>

                <div className="adm-type-meta">
                  <span className="adm-tag" style={{ color: type.color, background: `${type.color}1a` }}>
                    {familyLabel(type.unitFamily)} · {unitShort(type.baseUnit)}
                  </span>
                  <span className="adm-tag adm-tag--plain">{mode.label}</span>
                  <span className="adm-tag adm-tag--plain">
                    {used} product{used === 1 ? "" : "s"}
                  </span>
                  <span className="adm-tag adm-tag--plain">
                    {(type.attributes || []).length} attribute{(type.attributes || []).length === 1 ? "" : "s"}
                  </span>
                  {type.variantMode === "unit" && (
                    <span className="adm-tag adm-tag--plain">
                      {(type.unitOptions || []).length} pack option{(type.unitOptions || []).length === 1 ? "" : "s"}
                    </span>
                  )}
                  {type.variantMode === "size" && (
                    <span className="adm-tag adm-tag--plain">
                      {(type.sizeChart?.rows || []).length} sizes
                    </span>
                  )}
                </div>

                <p className="adm-type-hint">{mode.hint}</p>

                {type.variantMode === "size" && <MiniSizeChart chart={type.sizeChart} />}

                {type.variantMode === "unit" && (type.unitOptions || []).length > 0 && (
                  <div className="adm-chip-row">
                    {type.unitOptions.map((option) => (
                      <span className="adm-chip" key={option.id}>
                        {option.label} <small>×{option.qty} {unitShort(type.baseUnit)}</small>
                      </span>
                    ))}
                  </div>
                )}

                {(type.attributes || []).length > 0 && (
                  <div className="adm-chip-row">
                    {type.attributes.map((attr) => (
                      <span className="adm-chip adm-chip--soft" key={attr.id}>
                        {attr.label}
                        {attr.inputType === "select" && attr.options?.length ? (
                          <small>{attr.options.length} options</small>
                        ) : (
                          <small>{ATTRIBUTE_TYPES.find((t) => t.value === attr.inputType)?.label || attr.inputType}</small>
                        )}
                      </span>
                    ))}
                  </div>
                )}

                <div className="adm-type-card-foot">
                  <button
                    type="button"
                    className="adm-btn adm-btn--ghost adm-btn--sm"
                    onClick={() => setModal({ mode: "edit", type })}
                  >
                    <FiEdit2 aria-hidden="true" /> Edit
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn--ghost adm-btn--sm"
                    onClick={() => setModal({ mode: "copy", type })}
                    title="Create a new type pre-filled from this one"
                  >
                    <FiCopy aria-hidden="true" /> Duplicate
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn--danger adm-btn--sm"
                    onClick={() => handleDelete(type)}
                    disabled={type.isSystem || used > 0}
                    title={
                      type.isSystem
                        ? "System types cannot be deleted"
                        : used > 0
                          ? "Move or delete the products using this type first"
                          : "Delete this type"
                    }
                  >
                    <FiTrash2 aria-hidden="true" /> Delete
                  </button>
                  {structuralLocked && (
                    <span className="adm-type-lock" title="Pricing structure is locked while products use this type">
                      <FiLock aria-hidden="true" /> Structure locked
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="adm-note" style={{ marginTop: 16 }}>
        <FiInfo aria-hidden="true" />
        <span>
          Types are stored per tenant at <code>{tenantKey(tenantId, "types")}</code>. Editing or
          deleting a type here never touches another tenant&apos;s types
          {tenantId === STOREFRONT_TENANT_ID
            ? ", and the built-in Watches type stays protected because the Velora storefront catalogue depends on it."
            : "."}
        </span>
      </div>

      {modal && (
        <TypeModal
          key={`${modal.mode}-${modal.type?.id || "new"}`}
          mode={modal.mode}
          type={modal.type}
          tenantId={tenantId}
          tenantName={storeName}
          productCount={modal.type ? counts[modal.type.id] || 0 : 0}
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
