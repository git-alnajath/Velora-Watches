import React, { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  FiExternalLink,
  FiGrid,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiSettings,
  FiShoppingBag,
  FiUsers,
  FiX,
} from "react-icons/fi";
import "./admin.css";
import veloraLogo from "../assets/images/brand/velora-logo.svg";
import { getSession, logoutAdmin } from "./adminStore";
import { readOrders } from "../utils/orders";

const PAGE_META = {
  "/admin/dashboard": { title: "Dashboard", subtitle: "Store performance at a glance" },
  "/admin/products": { title: "Products", subtitle: "Manage the Velora catalogue" },
  "/admin/orders": { title: "Orders", subtitle: "Track and update customer orders" },
  "/admin/customers": { title: "Customers", subtitle: "People who shop with Velora" },
  "/admin/settings": { title: "Settings", subtitle: "Store preferences and admin access" },
};

const NAV_LINKS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: <FiGrid aria-hidden="true" /> },
  { to: "/admin/products", label: "Products", icon: <FiPackage aria-hidden="true" /> },
  { to: "/admin/orders", label: "Orders", icon: <FiShoppingBag aria-hidden="true" />, badgeKey: "pendingOrders" },
  { to: "/admin/customers", label: "Customers", icon: <FiUsers aria-hidden="true" /> },
  { to: "/admin/settings", label: "Settings", icon: <FiSettings aria-hidden="true" /> },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingOrders, setPendingOrders] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const session = getSession();
  const meta = PAGE_META[location.pathname] || { title: "Admin", subtitle: "Velora console" };

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const sync = () => {
      const orders = readOrders();
      setPendingOrders(orders.filter((order) => order.status === "Processing").length);
    };
    sync();
    window.addEventListener("veloraOrdersUpdated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("veloraOrdersUpdated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const handleSignOut = () => {
    logoutAdmin();
    navigate("/admin", { replace: true });
  };

  return (
    <div className="adm-shell">
      <aside className={`adm-sidebar${sidebarOpen ? " open" : ""}`} aria-label="Admin navigation">
        <Link to="/admin/dashboard" className="adm-sidebar-brand">
          <img src={veloraLogo} alt="" />
          <div>
            <strong>VELORA</strong>
            <small>Admin Panel</small>
          </div>
        </Link>

        <div className="adm-sidebar-label">Manage</div>
        <nav className="adm-nav">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `adm-nav-link${isActive ? " active" : ""}`}
            >
              {link.icon}
              <span>{link.label}</span>
              {link.badgeKey === "pendingOrders" && pendingOrders > 0 && (
                <span className="adm-nav-badge">{pendingOrders}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="adm-sidebar-foot">
          <Link to="/" className="adm-nav-link">
            <FiExternalLink aria-hidden="true" />
            <span>View storefront</span>
          </Link>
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
            <Link to="/" className="adm-btn adm-btn--ghost adm-btn--sm">
              <FiExternalLink aria-hidden="true" /> <span className="adm-hide-sm">Storefront</span>
            </Link>
            <span className="adm-admin-chip">
              <span className="adm-avatar">{(session?.user || "A").slice(0, 1).toUpperCase()}</span>
              <span className="adm-chip-name">{session?.user || "admin"}</span>
            </span>
          </div>
        </header>

        <main className="adm-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
