import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FiCheckCircle,
  FiClock,
  FiEye,
  FiMail,
  FiMapPin,
  FiPhone,
  FiSearch,
  FiShoppingBag,
  FiTrendingUp,
  FiTruck,
  FiX,
} from "react-icons/fi";
import "./admin.css";
import { useAdmin } from "./AdminContext";
import TenantRequired from "./TenantRequired";
import { formatCompactINR, formatDate, formatINR, initials } from "./lib/units";
import { ORDER_STATUSES } from "../utils/orders";
import {
  ORDERS_EVENT,
  getTenantOrders,
  updateTenantOrderStatus,
} from "./lib/tenantStore";
import { STOREFRONT_TENANT_ID } from "../utils/tenantKeys";

const readItems = (order) => {
  if (!Array.isArray(order.items)) return [];
  return order.items.map((item) => ({
    name: item.name || "Item",
    variant: item.variant || item.size || item.option || "",
    qty: Number(item.qty ?? item.quantity ?? 1),
    price: Number(item.price) || 0,
  }));
};

function OrderModal({ order, onClose, onStatusChange }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const items = readItems(order);
  const itemsTotal = items.reduce((sum, item) => sum + item.qty * item.price, 0);
  const adjustment = (Number(order.total) || 0) - itemsTotal;

  return (
    <div
      className="adm-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="adm-modal" role="dialog" aria-modal="true" aria-labelledby="adm-order-title">
        <div className="adm-modal-head">
          <div>
            <h3 id="adm-order-title">Order {order.id}</h3>
            <p>Placed on {formatDate(order.date, true)}</p>
          </div>
          <button type="button" className="adm-modal-close" onClick={onClose} aria-label="Close">
            <FiX aria-hidden="true" />
          </button>
        </div>

        <div className="adm-modal-body">
          <div className="adm-detail-grid">
            <div className="adm-detail-box">
              <h4>Customer</h4>
              <p>
                <strong>{order.customer}</strong>
                <br />
                {order.email && (
                  <>
                    <FiMail aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: 6 }} />
                    {order.email}
                    <br />
                  </>
                )}
                {order.phone && (
                  <>
                    <FiPhone aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: 6 }} />
                    {order.phone}
                  </>
                )}
              </p>
            </div>
            <div className="adm-detail-box">
              <h4>Shipping address</h4>
              <p>
                <FiMapPin aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: 6 }} />
                {order.address || "No address provided"}
                {order.city ? `, ${order.city}` : ""}
              </p>
            </div>
            <div className="adm-detail-box">
              <h4>Payment method</h4>
              <p>{order.payment || "—"}</p>
            </div>
            <div className="adm-detail-box">
              <h4>Order status</h4>
              <select
                className="adm-select adm-inline-select"
                value={order.status}
                onChange={(event) => onStatusChange(order.id, event.target.value)}
                aria-label={`Status for order ${order.id}`}
              >
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="adm-order-items">
            {items.length === 0 ? (
              <div className="adm-order-item">
                <span>No line items recorded</span>
              </div>
            ) : (
              items.map((item, index) => (
                <div className="adm-order-item" key={`${item.name}-${index}`}>
                  <div>
                    <strong style={{ color: "#141414", fontWeight: 500 }}>{item.name}</strong>
                    <div className="adm-muted">
                      {item.variant ? `${item.variant} · ` : ""}Qty {item.qty} × {formatINR(item.price)}
                    </div>
                  </div>
                  <strong>{formatINR(item.qty * item.price)}</strong>
                </div>
              ))
            )}
          </div>

          <div className="adm-order-total">
            <span>
              Order total
              {adjustment > 0 ? ` (incl. ${formatINR(adjustment)} tax/shipping)` : ""}
            </span>
            <strong>{formatINR(order.total)}</strong>
          </div>
        </div>

        <div className="adm-modal-foot">
          <button type="button" className="adm-btn adm-btn--primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Orders() {
  const { tenantId, activeTenant, isPlatform } = useAdmin();
  const [orders, setOrders] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeId, setActiveId] = useState(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  const storeName = activeTenant?.name || "this tenant";
  const isVelora = tenantId === STOREFRONT_TENANT_ID;

  useEffect(() => {
    const load = () => setOrders(tenantId ? getTenantOrders(tenantId) : []);
    load();
    setQuery("");
    setStatusFilter("all");
    setActiveId(null);
    window.addEventListener(ORDERS_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(ORDERS_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, [tenantId]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const showToast = (message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2400);
  };

  const stats = useMemo(() => {
    const active = orders.filter((o) => o.status !== "Cancelled");
    return {
      total: orders.length,
      revenue: active.reduce((sum, o) => sum + (Number(o.total) || 0), 0),
      processing: orders.filter((o) => o.status === "Processing").length,
      inTransit: orders.filter((o) => o.status === "Shipped").length,
      delivered: orders.filter((o) => o.status === "Delivered").length,
      cancelled: orders.filter((o) => o.status === "Cancelled").length,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      if (!q) return true;
      return [order.id, order.customer, order.email, order.city, order.payment]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [orders, query, statusFilter]);

  const activeOrder = activeId ? orders.find((order) => order.id === activeId) : null;

  if (!tenantId) {
    return <TenantRequired moduleName="Orders" />;
  }

  const updateStatus = (id, status) => {
    const result = updateTenantOrderStatus(tenantId, id, status);
    if (!result.ok) {
      showToast(result.error || "Could not update the order");
      return;
    }
    setOrders(getTenantOrders(tenantId));
    showToast(`${id} marked as ${status}`);
  };

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Orders</h2>
          <p>
            {isVelora
              ? "Orders placed from the Velora storefront appear here automatically."
              : `Orders placed with ${storeName}. Only this tenant's orders are loaded here.`}
            {isPlatform ? " Platform admin viewing this tenant scope." : ""}
          </p>
        </div>
      </div>

      <div className="adm-stats">
        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Total orders</span>
            <span className="adm-stat-icon">
              <FiShoppingBag aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{stats.total}</div>
          <div className="adm-stat-sub">{stats.cancelled} cancelled</div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Revenue</span>
            <span className="adm-stat-icon green">
              <FiTrendingUp aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{formatCompactINR(stats.revenue)}</div>
          <div className="adm-stat-sub">Excludes cancelled orders</div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">To process</span>
            <span className="adm-stat-icon blue">
              <FiClock aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{stats.processing}</div>
          <div className="adm-stat-sub">{stats.inTransit} shipped and on the way</div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Delivered</span>
            <span className="adm-stat-icon green">
              <FiCheckCircle aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{stats.delivered}</div>
          <div className="adm-stat-sub">
            {stats.total ? Math.round((stats.delivered / stats.total) * 100) : 0}% of all orders
          </div>
        </article>
      </div>

      <section className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-search">
            <FiSearch aria-hidden="true" />
            <input
              className="adm-input"
              type="search"
              placeholder="Search order ID, customer, city…"
              aria-label="Search orders"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <select
            className="adm-select"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <span className="adm-toolbar-meta">
            {filtered.length} {filtered.length === 1 ? "order" : "orders"}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="adm-empty">
            <FiTruck aria-hidden="true" />
            <strong>No orders found</strong>
            <p>
              {orders.length === 0
                ? `No orders have been placed with ${storeName} yet.`
                : "Try a different search or status filter."}
            </p>
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th className="adm-col-optional">Items</th>
                  <th className="adm-col-optional">Payment</th>
                  <th className="adm-num">Total</th>
                  <th>Status</th>
                  <th className="adm-num">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => {
                  const items = readItems(order);
                  const qty = items.reduce((sum, item) => sum + item.qty, 0);
                  return (
                    <tr key={order.id}>
                      <td>
                        <div className="adm-product-name">{order.id}</div>
                        <div className="adm-muted">{formatDate(order.date)}</div>
                      </td>
                      <td>
                        <div className="adm-user-cell">
                          <span className="adm-avatar">{initials(order.customer)}</span>
                          <div>
                            <strong>{order.customer}</strong>
                            <span>{order.city || order.email || "—"}</span>
                          </div>
                        </div>
                      </td>
                      <td className="adm-col-optional">
                        {qty} {qty === 1 ? "item" : "items"}
                      </td>
                      <td className="adm-col-optional">{order.payment || "—"}</td>
                      <td className="adm-num" style={{ fontWeight: 600 }}>
                        {formatINR(order.total)}
                      </td>
                      <td>
                        <span className={`adm-pill adm-pill--${String(order.status).toLowerCase()}`}>
                          {order.status}
                        </span>
                      </td>
                      <td>
                        <div className="adm-actions">
                          <button
                            type="button"
                            className="adm-btn adm-btn--ghost adm-btn--sm"
                            onClick={() => setActiveId(order.id)}
                          >
                            <FiEye aria-hidden="true" /> View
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

      {activeOrder && (
        <OrderModal
          order={activeOrder}
          onClose={() => setActiveId(null)}
          onStatusChange={updateStatus}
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
