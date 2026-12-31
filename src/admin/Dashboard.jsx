import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiBox,
  FiClock,
  FiEdit3,
  FiExternalLink,
  FiHeart,
  FiPackage,
  FiPlus,
  FiShoppingCart,
  FiTag,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";
import "./admin.css";
import {
  SOURCES,
  buildCatalog,
  formatCompactINR,
  formatDate,
  formatINR,
  getCatalogStats,
  listCustomers,
} from "./adminStore";
import { readOrders } from "../utils/orders";
import { readProductOverrides } from "../utils/productOverrides";

const readJson = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
};

const PRICE_BANDS = [
  { label: "Under ₹5K", min: 0, max: 5000 },
  { label: "₹5K – ₹10K", min: 5000, max: 10000 },
  { label: "₹10K – ₹20K", min: 10000, max: 20000 },
  { label: "₹20K +", min: 20000, max: Infinity },
];

export default function Dashboard() {
  const [catalog, setCatalog] = useState(() => buildCatalog());
  const [orders, setOrders] = useState(() => readOrders());
  const [cart, setCart] = useState(() => readJson("cart", []));
  const [wishlist, setWishlist] = useState(() => readJson("wishlist", []));
  const [customersVersion, setCustomersVersion] = useState(0);

  useEffect(() => {
    const syncProducts = () => setCatalog(buildCatalog());
    const syncOrders = () => setOrders(readOrders());
    const syncCart = () => setCart(readJson("cart", []));
    const syncWishlist = () => setWishlist(readJson("wishlist", []));
    const syncUsers = () => setCustomersVersion((v) => v + 1);

    window.addEventListener("veloraProductsUpdated", syncProducts);
    window.addEventListener("veloraOrdersUpdated", syncOrders);
    window.addEventListener("cartUpdated", syncCart);
    window.addEventListener("wishlistUpdated", syncWishlist);
    window.addEventListener("veloraAdminAuth", syncUsers);
    window.addEventListener("storage", syncProducts);
    window.addEventListener("storage", syncOrders);
    window.addEventListener("storage", syncCart);
    window.addEventListener("storage", syncWishlist);
    return () => {
      window.removeEventListener("veloraProductsUpdated", syncProducts);
      window.removeEventListener("veloraOrdersUpdated", syncOrders);
      window.removeEventListener("cartUpdated", syncCart);
      window.removeEventListener("wishlistUpdated", syncWishlist);
      window.removeEventListener("veloraAdminAuth", syncUsers);
      window.removeEventListener("storage", syncProducts);
      window.removeEventListener("storage", syncOrders);
      window.removeEventListener("storage", syncCart);
      window.removeEventListener("storage", syncWishlist);
    };
  }, []);

  const stats = useMemo(() => getCatalogStats(catalog), [catalog]);
  const overrides = useMemo(() => readProductOverrides(), [catalog]);

  const customers = useMemo(() => listCustomers(), [customersVersion, orders]);

  const visibleProducts = useMemo(() => catalog.filter((p) => !p.hidden), [catalog]);

  const visibleOrders = useMemo(
    () => orders.filter((o) => o.status !== "Cancelled"),
    [orders]
  );
  const revenue = useMemo(
    () => visibleOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [visibleOrders]
  );
  const deliveredCount = orders.filter((o) => o.status === "Delivered").length;
  const pendingCount = orders.filter((o) => o.status === "Processing").length;

  const cartCount = cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const cartValue = cart.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0),
    0
  );

  const registeredCount = customers.filter((c) => c.registered).length;

  const bySource = useMemo(() => {
    const map = {};
    visibleProducts.forEach((p) => {
      map[p.source] = (map[p.source] || 0) + 1;
    });
    return SOURCES.map((src) => ({
      key: src.key,
      label: src.label,
      color: src.color,
      count: map[src.key] || 0,
    })).sort((a, b) => b.count - a.count);
  }, [visibleProducts]);
  const maxSourceCount = Math.max(1, ...bySource.map((s) => s.count));

  const priceBands = useMemo(() => {
    const bands = PRICE_BANDS.map((band) => ({ ...band, count: 0 }));
    visibleProducts.forEach((p) => {
      const band = bands.find((b) => p.price >= b.min && p.price < b.max);
      if (band) band.count += 1;
    });
    return bands;
  }, [visibleProducts]);
  const maxBandCount = Math.max(1, ...priceBands.map((b) => b.count));

  const recentOrders = orders.slice(0, 5);

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Welcome back 👋</h2>
          <p>Here is what is happening at Velora today.</p>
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
          <div className="adm-stat-sub">Total price value of live products</div>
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
            {stats.hidden} hidden · {overrides.custom.length} custom added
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
          <div className="adm-stat-sub">{registeredCount} registered accounts</div>
        </article>
      </div>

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
            <span>Average watch price</span>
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

      <div className="adm-two-col">
        <section className="adm-card">
          <div className="adm-card-head" style={{ paddingBottom: 12 }}>
            <div>
              <h3 className="adm-card-title">Recent orders</h3>
              <p className="adm-card-sub">Latest activity from checkout</p>
            </div>
            <Link to="/admin/orders" className="adm-btn adm-btn--ghost adm-btn--sm">
              View all
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="adm-empty">
              <FiShoppingCart aria-hidden="true" />
              <strong>No orders yet</strong>
              <p>New orders from the storefront will appear here.</p>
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
              <h3 className="adm-card-title">Catalogue by collection</h3>
              <p className="adm-card-sub">{stats.visible} products across {SOURCES.length} collections</p>
            </div>
          </div>
          <div className="adm-card-body">
            <div className="adm-bars">
              {bySource.map((src) => (
                <div className="adm-bar-row" key={src.key}>
                  <span className="adm-bar-name">
                    <span className="adm-dot" style={{ background: src.color }} />
                    {src.label}
                  </span>
                  <div className="adm-bar-track">
                    <div
                      className="adm-bar-fill"
                      style={{
                        width: `${(src.count / maxSourceCount) * 100}%`,
                        background: `linear-gradient(90deg, ${src.color}, ${src.color}cc)`,
                      }}
                    />
                  </div>
                  <span className="adm-bar-value">
                    <strong>{src.count}</strong>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div className="adm-two-col adm-two-col--even">
        <section className="adm-card">
          <div className="adm-card-head" style={{ paddingBottom: 0 }}>
            <div>
              <h3 className="adm-card-title">Price distribution</h3>
              <p className="adm-card-sub">Live products grouped by price range</p>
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
              <p className="adm-card-sub">Shortcuts to manage the store</p>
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
              <Link to="/admin/orders" className="adm-quick">
                <FiShoppingCart aria-hidden="true" /> Review orders
              </Link>
              <Link to="/" className="adm-quick">
                <FiExternalLink aria-hidden="true" /> Open storefront
              </Link>
            </div>
            <div className="adm-note">
              <FiBox aria-hidden="true" />
              <span>
                Product edits and new products are saved in this browser and appear on the
                storefront immediately. Orders placed from checkout are added to the Orders page.
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
