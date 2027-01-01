import React, { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  FiAlertCircle,
  FiArrowUpRight,
  FiCheckCircle,
  FiEdit2,
  FiLayers,
  FiPlay,
  FiPlus,
  FiRotateCcw,
  FiSearch,
  FiTrash2,
  FiUserPlus,
  FiX,
  FiPauseCircle,
} from "react-icons/fi";
import "./admin.css";
import { useAdmin } from "./AdminContext";
import { formatCompactINR, formatDate, formatINR } from "./lib/units";
import { TEMPLATES } from "./lib/templates";
import {
  PLANS,
  TENANTS_EVENT,
  addTenantRecord,
  deleteTenantRecord,
  readTenants,
  slugify,
  updateTenantRecord,
} from "./lib/tenants";
import {
  addTenantUser,
  generateTenantUsername,
  getTenantUser,
  isUsernameTaken,
  removeTenantUsers,
  resetAuthToDefaults,
  tenantLoginSummary,
} from "./adminStore";
import {
  ORDERS_EVENT,
  PRODUCTS_EVENT,
  TYPES_EVENT,
  initTenantData,
  platformGetOverview,
  resetTenantData,
} from "./lib/tenantStore";

const COLORS = ["#c9a24b", "#b06a7a", "#2f7a45", "#3b5f9e", "#5b3e8e", "#a8552e", "#1f6b58", "#2f5d8a"];

function slugPreview(name) {
  const slug = slugify(name);
  return slug ? `t_${slug.replace(/-/g, "_")}` : "t_…";
}

function TenantModal({ mode, tenant, tenants, onClose, onSaved }) {
  const isEdit = mode === "edit" && !!tenant;
  const [form, setForm] = useState(() => ({
    name: tenant?.name || "",
    slug: tenant?.slug || "",
    slugTouched: isEdit,
    owner: tenant?.owner || "",
    email: tenant?.email || "",
    phone: tenant?.phone || "",
    tagline: tenant?.tagline || "",
    plan: tenant?.plan || "Starter",
    status: tenant?.status || "active",
    color: tenant?.color || "#c9a24b",
    templateKeys: tenant?.templateKeys?.length ? [...tenant.templateKeys] : ["apparel"],
    username: isEdit ? getTenantUser(tenant.id)?.username || "" : "",
    usernameTouched: isEdit,
    password: isEdit ? "" : "welcome123",
  }));
  const [error, setError] = useState("");
  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleName = (value) => {
    setForm((prev) => {
      const nextSlug = prev.slugTouched ? prev.slug : slugify(value);
      return {
        ...prev,
        name: value,
        slug: nextSlug,
        usernameTouched: prev.usernameTouched
          ? prev.usernameTouched
          : false,
        username:
          prev.usernameTouched || isEdit
            ? prev.username
            : nextSlug
              ? generateTenantUsername(nextSlug.replace(/-/g, "_"), value, `t_${nextSlug.replace(/-/g, "_")}`)
              : "",
      };
    });
  };

  const handleSlug = (value) => {
    const nextSlug = slugify(value);
    setForm((prev) => ({
      ...prev,
      slug: nextSlug,
      slugTouched: true,
      username: prev.usernameTouched || isEdit
        ? prev.username
        : nextSlug
          ? generateTenantUsername(nextSlug.replace(/-/g, "_"), prev.name, `t_${nextSlug.replace(/-/g, "_")}`)
          : "",
    }));
  };

  const toggleTemplate = (key) => {
    setForm((prev) => ({
      ...prev,
      templateKeys: prev.templateKeys.includes(key)
        ? prev.templateKeys.filter((item) => item !== key)
        : [...prev.templateKeys, key],
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setError("Store / tenant name is required.");
      return;
    }
    if (name.length > 48) {
      setError("Tenant name must be 48 characters or fewer.");
      return;
    }
    const email = form.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid contact email address.");
      return;
    }
    if (form.color && !/^#[0-9a-fA-F]{6}$/.test(form.color)) {
      setError("Accent colour must be a hex value like #c9a24b.");
      return;
    }

    if (isEdit) {
      const result = updateTenantRecord(tenant.id, {
        name,
        tagline: form.tagline.trim(),
        owner: form.owner.trim(),
        email,
        phone: form.phone.trim(),
        plan: form.plan,
        status: form.status,
        color: form.color,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSaved(`"${name}" updated`);
      onClose();
      return;
    }

    const slug = slugify(form.slug || name);
    const tenantId = slug ? `t_${slug.replace(/-/g, "_")}` : "";
    if (tenants.some((item) => item.id === tenantId || item.slug === slug)) {
      setError(`A tenant with the slug "${slug}" already exists. Pick another slug.`);
      return;
    }
    if (!form.templateKeys.length) {
      setError("Choose at least one product type template so the tenant can add products.");
      return;
    }

    const username = form.username.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,24}$/.test(username)) {
      setError("Admin username must be 3–24 characters (letters, numbers, . _ -).");
      return;
    }
    if (isUsernameTaken(username)) {
      setError(`The username "${username}" is already taken.`);
      return;
    }
    if (String(form.password).length < 4) {
      setError("Admin password must be at least 4 characters.");
      return;
    }

    const result = addTenantRecord({
      name,
      slug,
      owner: form.owner.trim(),
      email,
      phone: form.phone.trim(),
      tagline: form.tagline.trim(),
      plan: form.plan,
      status: "active",
      color: form.color,
      templateKeys: form.templateKeys,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }

    const userResult = addTenantUser({
      tenantId: result.tenant.id,
      username,
      password: String(form.password),
      label: result.tenant.name,
      name: `${result.tenant.name} admin`,
    });
    if (!userResult.ok) {
      deleteTenantRecord(result.tenant.id);
      setError(userResult.error || "Could not create the tenant admin login.");
      return;
    }

    initTenantData(result.tenant.id, form.templateKeys, result.tenant);
    onSaved(`"${name}" created · admin login ${username}`);
    onClose();
  };

  return (
    <div
      className="adm-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        className="adm-modal adm-modal--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="adm-tenant-modal-title"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="adm-modal-head">
          <div>
            <h3 id="adm-tenant-modal-title">{isEdit ? `Edit ${tenant.name}` : "Add a new tenant"}</h3>
            <p>
              {isEdit
                ? "Update store details, plan and status. Tenant data and product types are untouched."
                : "Creates an isolated workspace with its own product types, admin login and storage keys."}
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
            <div className="adm-field">
              <label htmlFor="adm-tenant-name">Store / tenant name</label>
              <input
                id="adm-tenant-name"
                ref={nameRef}
                className="adm-input"
                type="text"
                placeholder="e.g. Kavi Home Decor"
                value={form.name}
                onChange={(event) => handleName(event.target.value)}
              />
            </div>

            <div className="adm-field">
              <label htmlFor="adm-tenant-slug">URL slug</label>
              <input
                id="adm-tenant-slug"
                className="adm-input"
                type="text"
                placeholder="kavi-home-decor"
                value={form.slug}
                disabled={isEdit}
                onChange={(event) => handleSlug(event.target.value)}
              />
              <small className="adm-field-note">
                Tenant ID: <code>{isEdit ? tenant.id : slugPreview(form.slug || form.name)}</code>
                {isEdit ? " (fixed)" : " · cannot be changed later"}
              </small>
            </div>

            <div className="adm-field">
              <label htmlFor="adm-tenant-owner">Owner / contact</label>
              <input
                id="adm-tenant-owner"
                className="adm-input"
                type="text"
                placeholder="Owner name"
                value={form.owner}
                onChange={(event) => set("owner", event.target.value)}
              />
            </div>

            <div className="adm-field">
              <label htmlFor="adm-tenant-email">Contact email</label>
              <input
                id="adm-tenant-email"
                className="adm-input"
                type="email"
                placeholder="hello@store.example"
                value={form.email}
                onChange={(event) => set("email", event.target.value)}
              />
            </div>

            <div className="adm-field">
              <label htmlFor="adm-tenant-phone">Contact phone</label>
              <input
                id="adm-tenant-phone"
                className="adm-input"
                type="text"
                placeholder="+91 …"
                value={form.phone}
                onChange={(event) => set("phone", event.target.value)}
              />
            </div>

            <div className="adm-field">
              <label htmlFor="adm-tenant-tagline">Tagline</label>
              <input
                id="adm-tenant-tagline"
                className="adm-input"
                type="text"
                placeholder="Short store tagline"
                value={form.tagline}
                onChange={(event) => set("tagline", event.target.value)}
              />
            </div>

            <div className="adm-field">
              <label htmlFor="adm-tenant-plan">Plan</label>
              <select
                id="adm-tenant-plan"
                className="adm-select"
                value={form.plan}
                onChange={(event) => set("plan", event.target.value)}
              >
                {PLANS.map((plan) => (
                  <option key={plan} value={plan}>
                    {plan}
                  </option>
                ))}
              </select>
            </div>

            {isEdit ? (
              <div className="adm-field">
                <label htmlFor="adm-tenant-status">Status</label>
                <select
                  id="adm-tenant-status"
                  className="adm-select"
                  value={form.status}
                  onChange={(event) => set("status", event.target.value)}
                  disabled={tenant.id === "t_velora"}
                >
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
                <small className="adm-field-note">
                  {tenant.id === "t_velora"
                    ? "Velora Watches is the built-in storefront tenant and stays active."
                    : "Suspended tenants cannot sign in or open their workspace."}
                </small>
              </div>
            ) : (
              <div className="adm-field">
                <span className="adm-label">Status</span>
                <div className="adm-muted" style={{ fontSize: 13, padding: "10px 0" }}>
                  New tenants start as <strong>Active</strong>.
                </div>
              </div>
            )}

            <div className="adm-field adm-span-2">
              <span className="adm-label">Accent colour</span>
              <div className="adm-color-row">
                <input
                  className="adm-color-input"
                  type="color"
                  value={form.color}
                  aria-label="Tenant accent colour"
                  onChange={(event) => set("color", event.target.value)}
                />
                <div className="adm-swatches">
                  {COLORS.map((color) => (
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
          </div>

          <div className="adm-form-section">
            <div className="adm-section-head">
              <h4>Product types for this tenant</h4>
              <p>
                {isEdit
                  ? "Templates are applied when a tenant is created. Manage this tenant's types in its Product types page."
                  : "Each selected template is copied into the tenant as its own editable product type. New tenants start with an empty catalogue."}
              </p>
            </div>
            <div className="adm-check-grid">
              {TEMPLATES.map((tpl) => {
                const checked = form.templateKeys.includes(tpl.key);
                return (
                  <label
                    key={tpl.key}
                    className={`adm-check-card${checked ? " active" : ""}${isEdit ? " disabled" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isEdit}
                      onChange={() => toggleTemplate(tpl.key)}
                    />
                    <span className="adm-dot" style={{ background: tpl.color }} />
                    <span>
                      <strong>{tpl.name}</strong>
                      <small>{tpl.description}</small>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {!isEdit && (
            <div className="adm-form-section">
              <div className="adm-section-head">
                <h4>Tenant admin login</h4>
                <p>This account only ever sees the new tenant&apos;s own workspace.</p>
              </div>
              <div className="adm-form-grid">
                <div className="adm-field">
                  <label htmlFor="adm-tenant-user">Username</label>
                  <input
                    id="adm-tenant-user"
                    className="adm-input"
                    type="text"
                    autoComplete="off"
                    placeholder="e.g. kavi"
                    value={form.username}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, username: event.target.value, usernameTouched: true }))
                    }
                  />
                  <small className="adm-field-note">3–24 lowercase letters, numbers, . _ -</small>
                </div>
                <div className="adm-field">
                  <label htmlFor="adm-tenant-pass">Password</label>
                  <input
                    id="adm-tenant-pass"
                    className="adm-input"
                    type="text"
                    autoComplete="off"
                    placeholder="At least 4 characters"
                    value={form.password}
                    onChange={(event) => set("password", event.target.value)}
                  />
                  <small className="adm-field-note">Shown in plain text because this is a browser-only demo.</small>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="adm-modal-foot">
          <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="adm-btn adm-btn--primary">
            {isEdit ? <FiCheckCircle aria-hidden="true" /> : <FiUserPlus aria-hidden="true" />}{" "}
            {isEdit ? "Save tenant" : "Create tenant"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Tenants() {
  const { isPlatform, refresh, setActiveTenant } = useAdmin();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [version, setVersion] = useState(0);
  const [modal, setModal] = useState(null);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  const bump = () => setVersion((value) => value + 1);

  useEffect(() => {
    const events = [TENANTS_EVENT, PRODUCTS_EVENT, ORDERS_EVENT, TYPES_EVENT, "storage", "veloraAdminAuth"];
    events.forEach((name) => window.addEventListener(name, bump));
    return () => events.forEach((name) => window.removeEventListener(name, bump));
  }, []);

  useEffect(() => {
    if (searchParams.get("new") === "1" && isPlatform) {
      setModal({ mode: "add", tenant: null });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, isPlatform]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const showToast = (message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3200);
  };

  // Cross-tenant data is only ever computed for platform accounts.
  const overview = useMemo(
    () => (isPlatform ? platformGetOverview() : null),
    [version, isPlatform]
  );

  if (!isPlatform) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const filtered = overview.tenants.filter((tenant) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [tenant.name, tenant.id, tenant.owner, tenant.email, tenant.plan]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(q));
  });

  const openWorkspace = (tenant) => {
    if (tenant.status !== "active") {
      showToast(`${tenant.name} is suspended. Activate it before opening its workspace.`);
      return;
    }
    if (setActiveTenant(tenant.id)) navigate("/admin/products");
  };

  const toggleStatus = (tenant) => {
    if (tenant.id === "t_velora") {
      showToast("Velora Watches is the built-in storefront tenant and stays active.");
      return;
    }
    const nextStatus = tenant.status === "active" ? "suspended" : "active";
    if (
      nextStatus === "suspended" &&
      !window.confirm(`Suspend ${tenant.name}? Its admins will be signed out and cannot sign in until reactivated.`)
    ) {
      return;
    }
    const result = updateTenantRecord(tenant.id, { status: nextStatus });
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    showToast(nextStatus === "active" ? `${tenant.name} reactivated` : `${tenant.name} suspended`);
  };

  const resetData = (tenant) => {
    if (
      !window.confirm(
        `Reset ${tenant.name}'s workspace? Its product types, catalogue, orders, customers and settings return to defaults. Other tenants are not affected.`
      )
    ) {
      return;
    }
    resetTenantData(tenant.id);
    bump();
    showToast(`${tenant.name} workspace reset`);
  };

  const removeTenant = (tenant) => {
    if (tenant.id === "t_velora") {
      showToast("Velora Watches is the built-in storefront tenant and cannot be deleted.");
      return;
    }
    if (
      !window.confirm(
        `Delete "${tenant.name}" and all of its data? Its admin login, product types, products, orders and settings stored in this browser will be removed. This cannot be undone.`
      )
    ) {
      return;
    }
    deleteTenantRecord(tenant.id);
    removeTenantUsers(tenant.id);
    refresh();
    bump();
    showToast(`${tenant.name} deleted`);
  };

  const restoreLogins = () => {
    if (!window.confirm("Restore the default demo admin logins (platform + demo tenants) and current tenant logins?")) {
      return;
    }
    resetAuthToDefaults();
    showToast("Default admin logins restored");
  };

  const handleSaved = (message) => {
    refresh();
    bump();
    showToast(message);
  };

  const { totals } = overview;

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Tenants</h2>
          <p>
            Every store on the platform runs in its own isolated workspace. Create tenants, pick
            their product-type templates and control who can sign in.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="adm-btn adm-btn--ghost" onClick={restoreLogins}>
            <FiRotateCcw aria-hidden="true" /> Restore demo logins
          </button>
          <button
            type="button"
            className="adm-btn adm-btn--primary"
            onClick={() => setModal({ mode: "add", tenant: null })}
          >
            <FiPlus aria-hidden="true" /> Add tenant
          </button>
        </div>
      </div>

      <div className="adm-stats">
        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Tenants</span>
            <span className="adm-stat-icon blue">
              <FiLayers aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{totals.tenants}</div>
          <div className="adm-stat-sub">{totals.active} active · {totals.tenants - totals.active} suspended</div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Network revenue</span>
            <span className="adm-stat-icon green">
              <FiCheckCircle aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{formatCompactINR(totals.revenue)}</div>
          <div className="adm-stat-sub">{totals.orders} orders · excludes cancelled</div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Live products</span>
            <span className="adm-stat-icon">
              <FiLayers aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{totals.products}</div>
          <div className="adm-stat-sub">{totals.types} product types across tenants</div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Customers</span>
            <span className="adm-stat-icon rose">
              <FiLayers aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{totals.customers}</div>
          <div className="adm-stat-sub">Scoped per tenant workspace</div>
        </article>
      </div>

      <section className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-search">
            <FiSearch aria-hidden="true" />
            <input
              className="adm-input"
              type="search"
              placeholder="Search tenant, id, owner, email…"
              aria-label="Search tenants"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <span className="adm-toolbar-meta">
            {filtered.length} of {overview.tenants.length} tenants
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="adm-empty">
            <FiLayers aria-hidden="true" />
            <strong>No tenants match</strong>
            <p>Try a different search, or add a new tenant.</p>
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Tenant</th>
                  <th className="adm-col-optional">Admin login</th>
                  <th className="adm-col-optional">Plan</th>
                  <th className="adm-num">Types</th>
                  <th className="adm-num">Products</th>
                  <th className="adm-num">Orders</th>
                  <th className="adm-num">Revenue</th>
                  <th>Status</th>
                  <th className="adm-num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tenant) => {
                  const login = tenantLoginSummary(tenant.id);
                  const isVelora = tenant.id === "t_velora";
                  return (
                    <tr key={tenant.id}>
                      <td>
                        <div className="adm-user-cell">
                          <span
                            className="adm-avatar adm-avatar--tenant"
                            style={{ background: `${tenant.color}22`, color: tenant.color }}
                          >
                            {tenant.name.slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <strong>
                              {tenant.name}
                              {tenant.demo && (
                                <span className="adm-badge-chip" style={{ marginLeft: 8 }}>
                                  Demo
                                </span>
                              )}
                            </strong>
                            <span>
                              {tenant.id} · {tenant.owner || "No owner"} · since {formatDate(tenant.createdAt)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="adm-col-optional">
                        {login.username ? (
                          <>
                            <code>{login.username}</code>
                            {login.demoPassword && (
                              <div className="adm-muted">
                                password <code>{login.demoPassword}</code>
                              </div>
                            )}
                          </>
                        ) : (
                          <span className="adm-muted">No login</span>
                        )}
                      </td>
                      <td className="adm-col-optional">
                        {tenant.plan}
                        {tenant.email && <div className="adm-muted">{tenant.email}</div>}
                      </td>
                      <td className="adm-num">{tenant.typesCount}</td>
                      <td className="adm-num">{tenant.stats.visible}</td>
                      <td className="adm-num">{tenant.ordersCount}</td>
                      <td className="adm-num" style={{ fontWeight: 600 }}>
                        {formatINR(tenant.revenue)}
                      </td>
                      <td>
                        <span
                          className={`adm-pill adm-pill--${tenant.status === "active" ? "live" : "hidden"}`}
                        >
                          {tenant.status === "active" ? "Active" : "Suspended"}
                        </span>
                      </td>
                      <td>
                        <div className="adm-actions adm-actions--tight">
                          <button
                            type="button"
                            className="adm-btn adm-btn--ghost adm-btn--sm"
                            onClick={() => openWorkspace(tenant)}
                            title={`Open ${tenant.name} workspace`}
                          >
                            Open <FiArrowUpRight aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn--ghost adm-btn--sm"
                            onClick={() => setModal({ mode: "edit", tenant })}
                            title="Edit tenant"
                          >
                            <FiEdit2 aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn--ghost adm-btn--sm"
                            onClick={() => toggleStatus(tenant)}
                            disabled={isVelora}
                            title={
                              isVelora
                                ? "Velora stays active"
                                : tenant.status === "active"
                                  ? "Suspend tenant"
                                  : "Reactivate tenant"
                            }
                          >
                            {tenant.status === "active" ? (
                              <FiPauseCircle aria-hidden="true" />
                            ) : (
                              <FiPlay aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn--ghost adm-btn--sm"
                            onClick={() => resetData(tenant)}
                            title="Reset this tenant's workspace data"
                          >
                            <FiRotateCcw aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn--danger adm-btn--sm"
                            onClick={() => removeTenant(tenant)}
                            disabled={isVelora}
                            title={
                              isVelora
                                ? "Velora is the built-in storefront tenant and cannot be deleted"
                                : "Delete tenant and its data"
                            }
                          >
                            <FiTrash2 aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="adm-note" style={{ marginTop: 16 }}>
        <FiAlertCircle aria-hidden="true" />
        <span>
          Frontend-only demo: tenants, logins and isolation are enforced in this browser&apos;s
          localStorage — not real security. With a backend, the tenant ID must come from the
          verified session token and every query must be filtered by it.
        </span>
      </div>

      {modal && (
        <TenantModal
          key={`${modal.mode}-${modal.tenant?.id || "new"}`}
          mode={modal.mode}
          tenant={modal.tenant}
          tenants={readTenants()}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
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

