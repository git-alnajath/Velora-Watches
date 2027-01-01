import React, { Suspense, useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  FiBookOpen,
  FiBriefcase,
  FiExternalLink,
  FiGrid,
  FiLayers,
  FiLock,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiSettings,
  FiShoppingBag,
  FiSliders,
  FiUsers,
  FiX,
} from "react-icons/fi";
import "./admin.css";
import veloraLogo from "../assets/images/brand/velora-logo.svg";
import { logoutAdmin } from "./adminStore";
import { STOREFRONT_TENANT_ID } from "../utils/tenantKeys";
import { useAdmin } from "./AdminContext";
import { getTenantOrders } from "./lib/tenantStore";

const ICONS = {
  dashboard: <FiGrid aria-hidden="true" />,
  tenants: <FiLayers aria-hidden="true" />,
  library: <FiBookOpen aria-hidden="true" />,
  products: <FiPackage aria-hidden="true" />,
  orders: <FiShoppingBag aria-hidden="true" />,
  customers: <FiUsers aria-hidden="true" />,
  types: <FiSliders aria-hidden="true" />,
  settings: <FiSettings aria-hidden="true" />,
};

const PLATFORM_NAV = [
  { to: "/admin/dashboard", label: "Overview", key: "dashboard" },
  { to: "/admin/tenants", label: "Tenants", key: "tenants" },
  { to: "/admin/type-library", label: "Type library", key: "library" },
];

const WORKSPACE_NAV_PLATFORM = [
  { to: "/admin/products", label: "Products", key: "products" },
  { to: "/admin/orders", label: "Orders", key: "orders", badgeKey: "pendingOrders" },
  { to: "/admin/customers", label: "Customers", key: "customers" },
  { to: "/admin/types", label: "Product types", key: "types" },
  { to: "/admin/settings", label: "Settings", key: "settings" },
];

const WORKSPACE_NAV_TENANT = [
  { to: "/admin/dashboard", label: "Dashboard", key: "dashboard" },
  ...WORKSPACE_NAV_PLATFORM,
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingOrders, setPendingOrders] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const { session, isPlatform, tenantId, activeTenant, tenants, setActiveTenant } = useAdmin();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const sync = () => {
      if (!tenantId) {
        setPendingOrders(0);
        return;
      }
      try {
        setPendingOrders(
          getTenantOrders(tenantId).filter((order) => order.status === "Processing").length
        );
      } catch {
        setPendingOrders(0);
      }
    };
    sync();
    window.addEventListener("veloraOrdersUpdated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("veloraOrdersUpdated", sync);
      window.removeEventListener("storage", sync);
    };
  }, [tenantId, location.pathname]);

  const meta = useMemo(() => {
    const storeName = activeTenant?.name || "the selected tenant";
    switch (location.pathname) {
      case "/admin/tenants":
        return { title: "Tenants", subtitle: "Create and govern every store on the platform" };
      case "/admin/type-library":
        return { title: "Product type library", subtitle: "Global templates offered to new tenants" };
      case "/admin/dashboard":
        return isPlatform && !tenantId
          ? { title: "Platform overview", subtitle: "Network performance across every tenant" }
          : { title: "Dashboard", subtitle: `${storeName} performance at a glance` };
      case "/admin/products":
        return {
          title: "Products",
          subtitle: tenantId ? `Catalogue for ${storeName}` : "Select a tenant scope to manage products",
        };
      case "/admin/orders":
        return {
          title: "Orders",
          subtitle: tenantId ? `Orders placed with ${storeName}` : "Select a tenant scope to view orders",
        };
      case "/admin/customers":
        return {
          title: "Customers",
          subtitle: tenantId ? `People who shop with ${storeName}` : "Select a tenant scope to view customers",
        };
      case "/admin/types":
        return {
          title: "Product types",
          subtitle: tenantId
            ? `Units, variants and attributes defined by ${storeName}`
            : "Select a tenant scope to manage product types",
        };
      case "/admin/settings":
        return { title: "Settings", subtitle: "Store preferences and admin access" };
      default:
        return { title: "Admin", subtitle: "Velora Commerce console" };
    }
  }, [location.pathname, isPlatform, tenantId, activeTenant]);

  const handleSignOut = () => {
    logoutAdmin();
    navigate("/admin", { replace: true });
  };

  const workspaceLinks = isPlatform ? WORKSPACE_NAV_PLATFORM : WORKSPACE_NAV_TENANT;
  const showStorefront = isPlatform || tenantId === STOREFRONT_TENANT_ID;

  return (
    <div className="adm-shell">
      <aside className={`adm-sidebar${sidebarOpen ? " open" : ""}`} aria-label="Admin navigation">
        <Link to="/admin/dashboard" className="adm-sidebar-brand">
          <img src={veloraLogo} alt="" />
          <div>
            <strong>VELORA</strong>
            <small>{isPlatform ? "Platform console" : "Tenant workspace"}</small>
          </div>
        </Link>

        {isPlatform && (
          <>
            <div className="adm-sidebar-label">Platform</div>
            <nav className="adm-nav">
              {PLATFORM_NAV.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) => `adm-nav-link${isActive ? " active" : ""}`}
                >
                  {ICONS[link.key]}
                  <span>{link.label}</span>
                </NavLink>
              ))}
            </nav>
          </>
        )}

        <div className="adm-sidebar-label">
          {isPlatform
            ? activeTenant
              ? `Workspace · ${activeTenant.name}`
              : "Workspace · select a tenant"
            : activeTenant?.name || "Workspace"}
        </div>
        <nav className="adm-nav">
          {workspaceLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `adm-nav-link${isActive ? " active" : ""}`}
            >
              {ICONS[link.key]}
              <span>{link.label}</span>
              {link.badgeKey === "pendingOrders" && pendingOrders > 0 && (
                <span className="adm-nav-badge">{pendingOrders}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="adm-sidebar-foot">
          {showStorefront && (
            <Link to="/" className="adm-nav-link">
              <FiExternalLink aria-hidden="true" />
              <span>View storefront</span>
            </Link>
          )}
          <button type="button" className="adm-nav-link adm-signout" onClick={handleSignOut}>
            <FiLogOut aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div
        className={`adm-backdrop${sidebarOpen ? " open" : ""}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <div className="adm-main">
        <header className="adm-topbar">
          <button
            type="button"
            className="adm-hamburger"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label={sidebarOpen ? "Close menu" : "Open menu"}
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? <FiX aria-hidden="true" /> : <FiMenu aria-hidden="true" />}
          </button>

          <div className="adm-topbar-title">
            <h1>{meta.title}</h1>
            <p>{meta.subtitle}</p>
          </div>

          <div className="adm-topbar-actions">
            {isPlatform ? (
              <label className="adm-scope">
                <span className="adm-scope-label">Tenant scope</span>
                <select
                  className="adm-select adm-scope-select"
                  aria-label="Active tenant scope"
                  value={tenantId || ""}
                  onChange={(event) => setActiveTenant(event.target.value || null)}
                >
                  <option value="">All tenants · platform overview</option>
                  {tenants.map((tenant) => (
                    <option key={tenant.id} value={tenant.id}>
                      {tenant.name}
                      {tenant.status !== "active" ? " (suspended)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <span
                className="adm-scope-chip"
                title="Your login is locked to this tenant. Other tenants' data is never requested."
              >
                <FiLock aria-hidden="true" />
                <span>
                  <small>Tenant scope</small>
                  <strong>{activeTenant?.name || "—"}</strong>
                </span>
              </span>
            )}

            {showStorefront && (
              <Link to="/" className="adm-btn adm-btn--ghost adm-btn--sm">
                <FiExternalLink aria-hidden="true" /> <span className="adm-hide-sm">Storefront</span>
              </Link>
            )}

            <span className="adm-admin-chip" title={isPlatform ? "Platform admin" : "Tenant admin"}>
              <span className={`adm-avatar${isPlatform ? " adm-avatar--platform" : ""}`}>
                {isPlatform ? <FiBriefcase aria-hidden="true" /> : (session?.user || "A").slice(0, 1).toUpperCase()}
              </span>
              <span className="adm-chip-name">{session?.user || "admin"}</span>
            </span>
          </div>
        </header>

        <main className="adm-content">
          <Suspense fallback={<div className="adm-empty">Loading module…</div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
