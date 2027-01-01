import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiArrowUpRight,
  FiBox,
  FiClock,
  FiEdit3,
  FiExternalLink,
  FiHeart,
  FiLayers,
  FiPackage,
  FiPlus,
  FiShoppingCart,
  FiSliders,
  FiTag,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";
import "./admin.css";
import { useAdmin } from "./AdminContext";
import { formatCompactINR, formatDate, formatINR } from "./lib/units";
import {
  getCatalogStats,
  getTenantCatalog,
  getTenantOrders,
  listTenantCustomers,
  platformGetOverview,
  readTenantTypes,
} from "./lib/tenantStore";
import { STOREFRONT_TENANT_ID } from "../utils/tenantKeys";

const readJson = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
};

const PRICE_BANDS = [
  { label: "Under ₹1K", min: 0, max: 1000 },
  { label: "₹1K – ₹5K", min: 1000, max: 5000 },
  { label: "₹5K – ₹15K", min: 5000, max: 15000 },
  { label: "₹15K +", min: 15000, max: Infinity },
];

const DATA_EVENTS = [
  "veloraProductsUpdated",
  "veloraOrdersUpdated",
  "veloraTenantsUpdated",
  "veloraTypesUpdated",
  "veloraAdminAuth",
  "cartUpdated",
  "wishlistUpdated",
  "storage",
];

function useAdminDataVersion() {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((value) => value + 1);
    DATA_EVENTS.forEach((eventName) => window.addEventListener(eventName, bump));
    return () => DATA_EVENTS.forEach((eventName) => window.removeEventListener(eventName, bump));
  }, []);
  return version;
}

// ------------------------------------------------------------------ platform overview
function PlatformOverview() {
  const version = useAdminDataVersion();
  const navigate = useNavigate();
  const { setActiveTenant } = useAdmin();
  const overview = useMemo(() => platformGetOverview(), [version]);
  const { tenants, totals, recentOrders } = overview;

  const maxRevenue = Math.max(1, ...tenants.map((tenant) => tenant.revenue));
  const avgOrder = totals.orders ? totals.revenue / totals.orders : 0;

  const openWorkspace = (tenantId) => {
    if (setActiveTenant(tenantId)) navigate("/admin/products");
  };

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Every store, one calm view</h2>
          <p>
            Platform-only snapshot across all {totals.tenants} tenants. Pick a tenant in the scope
            switcher to work inside its workspace.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/admin/tenants" className="adm-btn adm-btn--ghost">
            <FiLayers aria-hidden="true" /> Manage tenants
          </Link>
          <Link to="/admin/tenants?new=1" className="adm-btn adm-btn--primary">
            <FiPlus aria-hidden="true" /> Add tenant
          </Link>
        </div>
      </div>

      <div className="adm-stats">
        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Active tenants</span>
            <span className="adm-stat-icon blue">
              <FiLayers aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">
            {totals.active}
            <span className="adm-stat-of"> / {totals.tenants}</span>
          </div>
          <div className="adm-stat-sub">{totals.tenants - totals.active} suspended</div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Network revenue</span>
            <span className="adm-stat-icon green">
              <FiTrendingUp aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{formatCompactINR(totals.revenue)}</div>
          <div className="adm-stat-sub">
            {totals.orders} orders · {totals.pending} to process
          </div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Live products</span>
            <span className="adm-stat-icon">
              <FiPackage aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{totals.products}</div>
          <div className="adm-stat-sub">
            {totals.types} product types · {formatCompactINR(totals.catalogueValue)} catalogue value
          </div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Customers</span>
            <span className="adm-stat-icon rose">
              <FiUsers aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{totals.customers}</div>
          <div className="adm-stat-sub">Across every tenant workspace</div>
        </article>
      </div>

      <div className="adm-mini-stats">
        <div className="adm-mini">
          <FiClock aria-hidden="true" />
          <div>
            <strong>{totals.pending}</strong>
            <span>Orders waiting to be processed</span>
          </div>
        </div>
        <div className="adm-mini">
          <FiTag aria-hidden="true" />
          <div>
            <strong>{formatINR(avgOrder)}</strong>
            <span>Average order value</span>
          </div>
        </div>
        <div className="adm-mini">
          <FiSliders aria-hidden="true" />
          <div>
            <strong>{totals.types}</strong>
            <span>Tenant product types configured</span>
          </div>
        </div>
        <div className="adm-mini">
          <FiPackage aria-hidden="true" />
          <div>
            <strong>{formatCompactINR(totals.catalogueValue)}</strong>
            <span>Catalogue value across tenants</span>
          </div>
        </div>
      </div>

      <div className="adm-two-col">
        <section className="adm-card">
          <div className="adm-card-head" style={{ paddingBottom: 0 }}>
            <div>
              <h3 className="adm-card-title">Revenue by tenant</h3>
              <p className="adm-card-sub">Excludes cancelled orders · tap a bar to open that workspace</p>
            </div>
          </div>
          <div className="adm-card-body">
            {tenants.length === 0 ? (
              <div className="adm-empty">
                <FiLayers aria-hidden="true" />
                <strong>No tenants yet</strong>
                <p>Create your first tenant to start selling.</p>
              </div>
            ) : (
              <div className="adm-bars">
                {tenants.map((tenant) => (
                  <button
                    type="button"
                    className="adm-bar-row adm-bar-row--click"
                    key={tenant.id}
                    onClick={() => openWorkspace(tenant.id)}
                    title={`Open ${tenant.name} workspace`}
                  >
                    <span className="adm-bar-name">
                      <span className="adm-dot" style={{ background: tenant.color }} />
                      {tenant.name}
                    </span>
                    <span className="adm-bar-track">
                      <span
                        className="adm-bar-fill"
                        style={{
                          display: "block",
                          width: `${Math.max(3, (tenant.revenue / maxRevenue) * 100)}%`,
                          background: `linear-gradient(90deg, ${tenant.color}, ${tenant.color}cc)`,
                        }}
                      />
                    </span>
                    <span className="adm-bar-value">
                      <strong>{formatCompactINR(tenant.revenue)}</strong>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head" style={{ paddingBottom: 12 }}>
            <div>
              <h3 className="adm-card-title">Latest orders · all tenants</h3>
              <p className="adm-card-sub">Platform-only view across workspaces</p>
            </div>
          </div>
          {recentOrders.length === 0 ? (
            <div className="adm-empty">
              <FiShoppingCart aria-hidden="true" />
              <strong>No orders yet</strong>
              <p>Orders from every tenant appear here.</p>
            </div>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Tenant</th>
                    <th className="adm-num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.slice(0, 6).map((order) => (
                    <tr key={`${order.tenantId}-${order.id}`}>
                      <td>
                        <div className="adm-product-name">{order.id}</div>
                        <div className="adm-muted">
                          {order.customer} · {formatDate(order.date)}
                        </div>
                      </td>
                      <td>
                        <span
                          className="adm-tag"
                          style={{ color: order.tenantColor, background: `${order.tenantColor}1a` }}
                        >
                          {order.tenantName}
                        </span>
                      </td>
                      <td className="adm-num">
                        <div style={{ fontWeight: 600 }}>{formatINR(order.total)}</div>
                        <span className={`adm-pill adm-pill--${String(order.status).toLowerCase()}`}>
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className="adm-card">
        <div className="adm-card-head" style={{ paddingBottom: 12 }}>
          <div>
            <h3 className="adm-card-title">Tenant performance</h3>
            <p className="adm-card-sub">Each store keeps its own catalogue, types, orders and customers</p>
          </div>
          <Link to="/admin/tenants" className="adm-btn adm-btn--ghost adm-btn--sm">
            View tenants
          </Link>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Tenant</th>
                <th className="adm-col-optional">Plan</th>
                <th className="adm-num">Types</th>
                <th className="adm-num">Products</th>
                <th className="adm-num">Orders</th>
                <th className="adm-num">Revenue</th>
                <th>Status</th>
                <th className="adm-num">Workspace</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((tenant) => (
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
                        <strong>{tenant.name}</strong>
                        <span>{tenant.id}</span>
                      </div>
                    </div>
                  </td>
                  <td className="adm-col-optional">{tenant.plan}</td>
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
                  <td className="adm-num">
                    <button
                      type="button"
                      className="adm-btn adm-btn--ghost adm-btn--sm"
                      onClick={() => openWorkspace(tenant.id)}
                      disabled={tenant.status !== "active"}
                    >
                      Open <FiArrowUpRight aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ tenant dashboard
function TenantDashboard({ tenantId, activeTenant }) {
  const { isPlatform } = useAdmin();
  const version = useAdminDataVersion();
  const isVelora = tenantId === STOREFRONT_TENANT_ID;

  const data = useMemo(() => {
    const catalog = getTenantCatalog(tenantId);
    const stats = getCatalogStats(catalog);
    const orders = getTenantOrders(tenantId);
    const customers = listTenantCustomers(tenantId);
    const types = readTenantTypes(tenantId);
    return { catalog, stats, orders, customers, types };
  }, [tenantId, version]);

  const { catalog, stats, orders, customers, types } = data;

  const cart = useMemo(() => (isVelora ? readJson("cart", []) : []), [isVelora, version]);
  const wishlist = useMemo(() => (isVelora ? readJson("wishlist", []) : []), [isVelora, version]);

  const visibleProducts = useMemo(() => catalog.filter((product) => !product.hidden), [catalog]);

  const revenue = useMemo(
    () =>
      orders
        .filter((order) => order.status !== "Cancelled")
        .reduce((sum, order) => sum + (Number(order.total) || 0), 0),
    [orders]
  );
  const deliveredCount = orders.filter((order) => order.status === "Delivered").length;
  const pendingCount = orders.filter((order) => order.status === "Processing").length;
  const registeredCount = customers.filter((customer) => customer.registered).length;

  const cartCount = cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const cartValue = cart.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0),
    0
  );

  const byType = useMemo(() => {
    const map = {};
    visibleProducts.forEach((product) => {
      const key = product.typeId || "none";
      map[key] = (map[key] || 0) + 1;
    });
    return types
      .map((type) => ({
        key: type.id,
        label: type.name,
        color: type.color || "#8a6424",
        count: map[type.id] || 0,
      }))
      .filter((entry) => entry.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [visibleProducts, types]);
  const maxTypeCount = Math.max(1, ...byType.map((entry) => entry.count));

  const priceBands = useMemo(() => {
    const bands = PRICE_BANDS.map((band) => ({ ...band, count: 0 }));
    visibleProducts.forEach((product) => {
      const band = bands.find((item) => product.price >= item.min && product.price < item.max);
      if (band) band.count += 1;
    });
    return bands;
  }, [visibleProducts]);
  const maxBandCount = Math.max(1, ...priceBands.map((band) => band.count));

  const recentOrders = orders.slice(0, 5);
  const storeName = activeTenant?.name || "this store";

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Welcome back 👋</h2>
          <p>
            Here is what is happening at {storeName} today.
            {isPlatform ? " You are viewing this tenant as the platform admin." : ""}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/admin/products" className="adm-btn adm-btn--ghost">
            <FiEdit3 aria-hidden="true" /> Manage products
          </Link>
          <Link to="/admin/products?new=1" className="adm-btn adm-btn--primary">
            <FiPlus aria-hidden="true" /> Add product
          </Link>
        </div>
      </div>

      <div className="adm-stats">
        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Total revenue</span>
            <span className="adm-stat-icon green">
              <FiTrendingUp aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{formatCompactINR(revenue)}</div>
          <div className="adm-stat-sub">
            {orders.length} orders · {deliveredCount} delivered
          </div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Catalogue value</span>
            <span className="adm-stat-icon">
              <FiBox aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{formatCompactINR(stats.totalValue)}</div>
          <div className="adm-stat-sub">Total base price value of live products</div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Live products</span>
            <span className="adm-stat-icon blue">
              <FiPackage aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{stats.visible}</div>
          <div className="adm-stat-sub">
            {stats.hidden} hidden · {stats.custom} custom added
          </div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Customers</span>
            <span className="adm-stat-icon rose">
              <FiUsers aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{customers.length}</div>
          <div className="adm-stat-sub">
            {isVelora ? `${registeredCount} registered accounts` : "From this tenant's orders"}
          </div>
        </article>
      </div>

      {isVelora ? (
        <div className="adm-mini-stats">
          <div className="adm-mini">
            <FiShoppingCart aria-hidden="true" />
            <div>
              <strong>
                {cartCount} {cartCount === 1 ? "item" : "items"}
              </strong>
              <span>Live cart · {formatCompactINR(cartValue)}</span>
            </div>
          </div>
          <div className="adm-mini">
            <FiHeart aria-hidden="true" />
            <div>
              <strong>{wishlist.length}</strong>
              <span>Saved to wishlist</span>
            </div>
          </div>
          <div className="adm-mini">
            <FiTag aria-hidden="true" />
            <div>
              <strong>{formatINR(stats.average)}</strong>
              <span>Average product price</span>
            </div>
          </div>
          <div className="adm-mini">
            <FiClock aria-hidden="true" />
            <div>
              <strong>{pendingCount}</strong>
              <span>Orders to process</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="adm-mini-stats">
          <div className="adm-mini">
            <FiSliders aria-hidden="true" />
            <div>
              <strong>{types.length}</strong>
              <span>Product types configured</span>
            </div>
          </div>
          <div className="adm-mini">
            <FiTag aria-hidden="true" />
            <div>
              <strong>{formatINR(stats.average)}</strong>
              <span>Average base price</span>
            </div>
          </div>
          <div className="adm-mini">
            <FiClock aria-hidden="true" />
            <div>
              <strong>{pendingCount}</strong>
              <span>Orders to process</span>
            </div>
          </div>
          <div className="adm-mini">
            <FiUsers aria-hidden="true" />
            <div>
              <strong>{customers.length}</strong>
              <span>Customers in workspace</span>
            </div>
          </div>
        </div>
      )}

      <div className="adm-two-col">
        <section className="adm-card">
          <div className="adm-card-head" style={{ paddingBottom: 12 }}>
            <div>
              <h3 className="adm-card-title">Recent orders</h3>
              <p className="adm-card-sub">Latest activity for {storeName}</p>
            </div>
            <Link to="/admin/orders" className="adm-btn adm-btn--ghost adm-btn--sm">
              View all
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="adm-empty">
              <FiShoppingCart aria-hidden="true" />
              <strong>No orders yet</strong>
              <p>New orders for this tenant will appear here.</p>
            </div>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th className="adm-num">Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <div className="adm-product-name">{order.id}</div>
                        <div className="adm-muted">{formatDate(order.date)}</div>
                      </td>
                      <td>{order.customer}</td>
                      <td className="adm-num">{formatINR(order.total)}</td>
                      <td>
                        <span className={`adm-pill adm-pill--${String(order.status).toLowerCase()}`}>
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="adm-card">
          <div className="adm-card-head" style={{ paddingBottom: 6 }}>
            <div>
              <h3 className="adm-card-title">Catalogue by product type</h3>
              <p className="adm-card-sub">
                {stats.visible} live products across {types.length} type{types.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          <div className="adm-card-body">
            {byType.length === 0 ? (
              <div className="adm-empty" style={{ padding: "26px 10px" }}>
                <FiPackage aria-hidden="true" />
                <strong>No live products yet</strong>
                <p>Add products to see the split by product type.</p>
              </div>
            ) : (
              <div className="adm-bars">
                {byType.map((entry) => (
                  <div className="adm-bar-row" key={entry.key}>
                    <span className="adm-bar-name">
                      <span className="adm-dot" style={{ background: entry.color }} />
                      {entry.label}
                    </span>
                    <div className="adm-bar-track">
                      <div
                        className="adm-bar-fill"
                        style={{
                          width: `${(entry.count / maxTypeCount) * 100}%`,
                          background: `linear-gradient(90deg, ${entry.color}, ${entry.color}cc)`,
                        }}
                      />
                    </div>
                    <span className="adm-bar-value">
                      <strong>{entry.count}</strong>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="adm-two-col adm-two-col--even">
        <section className="adm-card">
          <div className="adm-card-head" style={{ paddingBottom: 0 }}>
            <div>
              <h3 className="adm-card-title">Price distribution</h3>
              <p className="adm-card-sub">Live products grouped by base price range</p>
            </div>
          </div>
          <div className="adm-card-body">
            <div className="adm-columns">
              {priceBands.map((band) => (
                <div className="adm-col" key={band.label}>
                  <span className="adm-col-val">{band.count}</span>
                  <div
                    className="adm-col-bar"
                    style={{
                      height: `${band.count ? Math.max(7, (band.count / maxBandCount) * 72) : 2}%`,
                    }}
                    title={`${band.label}: ${band.count} products`}
                  />
                  <span className="adm-col-label">{band.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head" style={{ paddingBottom: 6 }}>
            <div>
              <h3 className="adm-card-title">Quick actions</h3>
              <p className="adm-card-sub">Shortcuts for this tenant workspace</p>
            </div>
          </div>
          <div className="adm-card-body">
            <div className="adm-quick-actions" style={{ marginBottom: 14 }}>
              <Link to="/admin/products?new=1" className="adm-quick">
                <FiPlus aria-hidden="true" /> Add new product
              </Link>
              <Link to="/admin/products" className="adm-quick">
                <FiPackage aria-hidden="true" /> Edit catalogue
              </Link>
              <Link to="/admin/types" className="adm-quick">
                <FiSliders aria-hidden="true" /> Manage product types
              </Link>
              <Link to="/admin/orders" className="adm-quick">
                <FiShoppingCart aria-hidden="true" /> Review orders
              </Link>
              {isVelora && (
                <Link to="/" className="adm-quick">
                  <FiExternalLink aria-hidden="true" /> Open storefront
                </Link>
              )}
            </div>
            <div className="adm-note">
              <FiBox aria-hidden="true" />
              <span>
                {isVelora
                  ? "Product edits and new products are saved in this browser and appear on the Velora storefront immediately. Orders placed from checkout are added to Velora's Orders page."
                  : `${storeName}'s catalogue, product types, orders and customers live under this tenant's own scope. No other tenant can read them, and this workspace never shows another store's data.`}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { tenantId, activeTenant, isPlatform } = useAdmin();
  if (isPlatform && !tenantId) return <PlatformOverview />;
  if (!tenantId) return null;
  return <TenantDashboard tenantId={tenantId} activeTenant={activeTenant} />;
}
