import React, { useEffect, useMemo, useState } from "react";
import {
  FiAward,
  FiRepeat,
  FiSearch,
  FiTrendingUp,
  FiUserCheck,
  FiUsers,
} from "react-icons/fi";
import "./admin.css";
import { useAdmin } from "./AdminContext";
import TenantRequired from "./TenantRequired";
import { formatCompactINR, formatDate, formatINR, initials } from "./lib/units";
import {
  ORDERS_EVENT,
  getTenantOrders,
  listTenantCustomers,
} from "./lib/tenantStore";
import { STOREFRONT_TENANT_ID } from "../utils/tenantKeys";

export default function Customers() {
  const { tenantId, activeTenant, isPlatform } = useAdmin();
  const [customers, setCustomers] = useState([]);
  const [orderCount, setOrderCount] = useState(0);
  const [query, setQuery] = useState("");

  const storeName = activeTenant?.name || "this tenant";
  const isVelora = tenantId === STOREFRONT_TENANT_ID;

  useEffect(() => {
    const load = () => {
      if (!tenantId) {
        setCustomers([]);
        setOrderCount(0);
        return;
      }
      setCustomers(listTenantCustomers(tenantId));
      setOrderCount(getTenantOrders(tenantId).length);
    };
    load();
    setQuery("");
    window.addEventListener(ORDERS_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(ORDERS_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, [tenantId]);

  const stats = useMemo(() => {
    const active = customers.filter((c) => c.orders > 0);
    const repeat = customers.filter((c) => c.orders >= 2).length;
    const registered = customers.filter((c) => c.registered).length;
    const spenders = active.length ? active : customers;
    const avg = spenders.length
      ? spenders.reduce((sum, c) => sum + c.spent, 0) / spenders.length
      : 0;
    return { total: customers.length, registered, repeat, avg };
  }, [customers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      [c.name, c.email, c.phone, c.city]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [customers, query]);

  const tier = (spent) => {
    if (spent >= 25000) return { label: "VIP", color: "#8a6424", bg: "#f6ecd4" };
    if (spent >= 10000) return { label: "Loyal", color: "#1f6b58", bg: "#e4f2ed" };
    if (spent > 0) return { label: "Active", color: "#2f5d8a", bg: "#e8f0f9" };
    return { label: "New", color: "#6b665e", bg: "#f0ece4" };
  };

  if (!tenantId) {
    return <TenantRequired moduleName="Customers" />;
  }

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Customers</h2>
          <p>
            {isVelora
              ? "Everyone who has ordered from Velora or created an account."
              : `People who have ordered from ${storeName}. Only this tenant's customers are loaded here.`}
            {isPlatform ? " Platform admin viewing this tenant scope." : ""}
          </p>
        </div>
      </div>

      <div className="adm-stats">
        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Total customers</span>
            <span className="adm-stat-icon rose">
              <FiUsers aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{stats.total}</div>
          <div className="adm-stat-sub">
            {isVelora ? `${stats.registered} registered accounts` : "From this tenant's orders"}
          </div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Registered</span>
            <span className="adm-stat-icon green">
              <FiUserCheck aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{stats.registered}</div>
          <div className="adm-stat-sub">
            {isVelora ? "Signed up on the storefront" : "Storefront accounts not connected yet"}
          </div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Repeat buyers</span>
            <span className="adm-stat-icon blue">
              <FiRepeat aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{stats.repeat}</div>
          <div className="adm-stat-sub">Customers with 2+ orders</div>
        </article>

        <article className="adm-stat">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Avg. spend</span>
            <span className="adm-stat-icon">
              <FiTrendingUp aria-hidden="true" />
            </span>
          </div>
          <div className="adm-stat-value">{formatCompactINR(stats.avg)}</div>
          <div className="adm-stat-sub">Lifetime value per buyer</div>
        </article>
      </div>

      <section className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-search">
            <FiSearch aria-hidden="true" />
            <input
              className="adm-input"
              type="search"
              placeholder="Search name, email, phone, city…"
              aria-label="Search customers"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <span className="adm-toolbar-meta">
            {filtered.length} {filtered.length === 1 ? "customer" : "customers"} · {orderCount}{" "}
            orders total
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="adm-empty">
            <FiUsers aria-hidden="true" />
            <strong>No customers found</strong>
            <p>Try a different name, email or city.</p>
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th className="adm-col-optional">Contact</th>
                  <th className="adm-col-optional">City</th>
                  <th className="adm-col-optional">Joined</th>
                  <th className="adm-num">Orders</th>
                  <th className="adm-num">Total spent</th>
                  <th>Tier</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => {
                  const badge = tier(customer.spent);
                  return (
                    <tr key={`${customer.name}-${customer.email}`}>
                      <td>
                        <div className="adm-user-cell">
                          <span className="adm-avatar">{initials(customer.name)}</span>
                          <div>
                            <strong>
                              {customer.name}
                              {customer.registered && (
                                <span
                                  className="adm-badge-chip"
                                  style={{ marginLeft: 8, background: "#e7f4ec", color: "#1f7a4d" }}
                                >
                                  Registered
                                </span>
                              )}
                            </strong>
                            <span>{customer.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="adm-col-optional">
                        <div style={{ fontSize: 13 }}>{customer.email}</div>
                        <div className="adm-muted">{customer.phone}</div>
                      </td>
                      <td className="adm-col-optional">{customer.city}</td>
                      <td className="adm-col-optional">{formatDate(customer.joined)}</td>
                      <td className="adm-num">{customer.orders}</td>
                      <td className="adm-num" style={{ fontWeight: 600 }}>
                        {formatINR(customer.spent)}
                      </td>
                      <td>
                        <span
                          className="adm-tag"
                          style={{ color: badge.color, background: badge.bg }}
                        >
                          {badge.label === "VIP" && (
                            <FiAward aria-hidden="true" style={{ marginRight: 4 }} />
                          )}
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
