import React, { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  FiArrowUpRight,
  FiBookOpen,
  FiCheckCircle,
  FiInfo,
  FiLock,
  FiPlus,
  FiSliders,
} from "react-icons/fi";
import "./admin.css";
import { useAdmin } from "./AdminContext";
import {
  ATTRIBUTE_TYPES,
  VARIANT_MODES,
  familyLabel,
  unitShort,
} from "./lib/units";
import { TEMPLATES } from "./lib/templates";
import { platformGetOverview } from "./lib/tenantStore";
import { PRODUCTS_EVENT, TYPES_EVENT } from "./lib/tenantStore";
import { TENANTS_EVENT } from "./lib/tenants";

export default function TypeLibrary() {
  const { isPlatform, setActiveTenant } = useAdmin();
  const navigate = useNavigate();
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const bump = () => setVersion((value) => value + 1);
    const events = [TENANTS_EVENT, TYPES_EVENT, PRODUCTS_EVENT, "storage"];
    events.forEach((name) => window.addEventListener(name, bump));
    return () => events.forEach((name) => window.removeEventListener(name, bump));
  }, []);

  // Cross-tenant data is only computed for platform accounts.
  const overview = useMemo(
    () => (isPlatform ? platformGetOverview() : null),
    [version, isPlatform]
  );

  if (!isPlatform) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const tenants = overview.tenants;

  const openTypeWorkspace = (tenant) => {
    if (tenant.status !== "active") return;
    if (setActiveTenant(tenant.id)) navigate("/admin/types");
  };

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Product type library</h2>
          <p>
            Platform-level templates offered when a new tenant is created. Each tenant receives an
            independent copy, so tenant edits never change these templates or another tenant&apos;s
            types.
          </p>
        </div>
        <button
          type="button"
          className="adm-btn adm-btn--primary"
          onClick={() => navigate("/admin/tenants?new=1")}
        >
          <FiPlus aria-hidden="true" /> Add tenant with templates
        </button>
      </div>

      <div className="adm-stats">
        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Global templates</span>
            <span className="adm-stat-icon">
              <FiBookOpen aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{TEMPLATES.length}</div>
          <div className="adm-stat-sub">Watches, apparel, grocery, fabrics, electronics</div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Tenant types in use</span>
            <span className="adm-stat-icon blue">
              <FiSliders aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{overview.totals.types}</div>
          <div className="adm-stat-sub">Across {overview.totals.tenants} tenants (includes custom types)</div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Active tenants</span>
            <span className="adm-stat-icon green">
              <FiCheckCircle aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{overview.totals.active}</div>
          <div className="adm-stat-sub">Templates are applied at tenant creation</div>
        </article>
      </div>

      <div className="adm-type-grid">
        {TEMPLATES.map((tpl) => {
          const mode = VARIANT_MODES[tpl.variantMode] || VARIANT_MODES.simple;
          const using = tenants.filter((tenant) => (tenant.templateKeys || []).includes(tpl.key));
          return (
            <article className="adm-card adm-type-card" key={tpl.key}>
              <div className="adm-type-card-head">
                <span
                  className="adm-type-glyph"
                  style={{ background: `${tpl.color}1f`, color: tpl.color }}
                >
                  {tpl.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="adm-type-card-title">
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <h3>{tpl.name}</h3>
                    <span className="adm-badge-chip">{tpl.key}</span>
                    <span className="adm-badge-chip" style={{ background: "#f0ece4", color: "#6b665e" }}>
                      <FiLock aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: 4 }} />
                      Template
                    </span>
                  </div>
                  <p>{tpl.description}</p>
                </div>
              </div>

              <div className="adm-type-meta">
                <span className="adm-tag" style={{ color: tpl.color, background: `${tpl.color}1a` }}>
                  {familyLabel(tpl.unitFamily)} · {unitShort(tpl.baseUnit)}
                </span>
                <span className="adm-tag adm-tag--plain">{mode.label}</span>
                <span className="adm-tag adm-tag--plain">
                  {(tpl.attributes || []).length} attribute{(tpl.attributes || []).length === 1 ? "" : "s"}
                </span>
                {tpl.variantMode === "unit" && (
                  <span className="adm-tag adm-tag--plain">
                    {(tpl.unitOptions || []).length} pack options
                  </span>
                )}
                {tpl.variantMode === "size" && (
                  <span className="adm-tag adm-tag--plain">
                    {(tpl.sizeChart?.rows || []).length} sizes · measurements in{" "}
                    {tpl.sizeChart?.unit === "cm" ? "cm" : "in"}
                  </span>
                )}
              </div>

              <p className="adm-type-hint">{mode.hint}</p>

              {tpl.variantMode === "size" && tpl.sizeChart && (
                <div className="adm-table-wrap" style={{ marginTop: 10 }}>
                  <table className="adm-table adm-table--compact">
                    <thead>
                      <tr>
                        <th>Size</th>
                        {tpl.sizeChart.columns.map((column) => (
                          <th key={column.id} className="adm-num">
                            {column.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {tpl.sizeChart.rows.map((row) => (
                        <tr key={row.label}>
                          <td>{row.label}</td>
                          {tpl.sizeChart.columns.map((column) => (
                            <td key={column.id} className="adm-num">
                              {row.values?.[column.id] || "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {tpl.variantMode === "unit" && (tpl.unitOptions || []).length > 0 && (
                <div className="adm-chip-row">
                  {tpl.unitOptions.map((option) => (
                    <span className="adm-chip" key={option.id}>
                      {option.label} <small>×{option.qty} {unitShort(tpl.baseUnit)}</small>
                    </span>
                  ))}
                </div>
              )}

              {(tpl.attributes || []).length > 0 && (
                <div className="adm-chip-row">
                  {tpl.attributes.map((attr) => (
                    <span className="adm-chip adm-chip--soft" key={attr.id}>
                      {attr.label}
                      <small>
                        {attr.inputType === "select"
                          ? `${(attr.options || []).length} options`
                          : ATTRIBUTE_TYPES.find((t) => t.value === attr.inputType)?.label || attr.inputType}
                      </small>
                    </span>
                  ))}
                </div>
              )}

              <div className="adm-type-card-foot" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
                <span className="adm-muted" style={{ fontSize: 12.5 }}>
                  Copied to {using.length} tenant{using.length === 1 ? "" : "s"}
                </span>
                {using.length > 0 ? (
                  <div className="adm-chip-row">
                    {using.map((tenant) => (
                      <button
                        key={tenant.id}
                        type="button"
                        className="adm-tenant-chip-btn"
                        style={{ color: tenant.color, background: `${tenant.color}14`, borderColor: `${tenant.color}33` }}
                        onClick={() => openTypeWorkspace(tenant)}
                        disabled={tenant.status !== "active"}
                        title={
                          tenant.status === "active"
                            ? `Open ${tenant.name} product types`
                            : `${tenant.name} is suspended`
                        }
                      >
                        {tenant.name} <FiArrowUpRight aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="adm-muted" style={{ fontSize: 12.5 }}>
                    No tenant uses this template yet — pick it when adding a tenant.
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="adm-note" style={{ marginTop: 16 }}>
        <FiInfo aria-hidden="true" />
        <span>
          Need a different pricing shape for one tenant? Open that tenant&apos;s workspace and use{" "}
          <strong>Product types</strong> to create or duplicate a type — templates here stay
          unchanged. System types like Velora&apos;s Watches type cannot be deleted because the
          built-in storefront catalogue depends on them.
        </span>
      </div>
    </div>
  );
}
