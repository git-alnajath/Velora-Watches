import React, { useEffect, useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import {
  FiArrowLeft,
  FiBriefcase,
  FiCheck,
  FiEye,
  FiEyeOff,
  FiLock,
  FiShield,
  FiUser,
} from "react-icons/fi";
import "./admin.css";
import veloraLogo from "../assets/images/brand/velora-logo.svg";
import { AUTH_EVENT, DEMO_LOGINS, getSession, loginAdmin } from "./adminStore";
import { AdminProvider } from "./AdminContext";

function AdminLogin({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = loginAdmin(username, password);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    onLogin();
  };

  const fillLogin = (login) => {
    setUsername(login.username);
    setPassword(login.password);
    setError("");
  };

  return (
    <div className="adm-login">
      <aside className="adm-login-brand">
        <Link to="/" className="adm-login-logo" aria-label="Velora store">
          <img src={veloraLogo} alt="Velora" />
          <span>VELORA</span>
        </Link>

        <div className="adm-login-copy">
          <small>Velora Commerce · Admin Console</small>
          <h1>One calm console for every store you run.</h1>
          <p>
            Platform owners govern every tenant, product type and module from a single UI. Each
            tenant signs in to a workspace that only ever shows their own catalogue, orders and
            customers.
          </p>
          <ul>
            <li>
              <FiCheck aria-hidden="true" /> Platform-wide tenancy controls and tenant filter
            </li>
            <li>
              <FiCheck aria-hidden="true" /> Strict tenant scope — tenant logins never see another store
            </li>
            <li>
              <FiCheck aria-hidden="true" /> Product types for size charts, weight packs, lengths &amp; pieces
            </li>
          </ul>
        </div>

        <div className="adm-login-foot">© {new Date().getFullYear()} VELORA · Multi-tenant commerce admin</div>
      </aside>

      <section className="adm-login-panel">
        <form className="adm-login-form" onSubmit={handleSubmit} noValidate>
          <h2>Sign in to your workspace</h2>
          <p>
            Use a <strong>platform admin</strong> account to manage tenants, or a{" "}
            <strong>tenant admin</strong> account for a single store.
          </p>

          {error && (
            <div className="adm-error" role="alert">
              <FiLock aria-hidden="true" /> {error}
            </div>
          )}

          <div className="adm-field">
            <label htmlFor="adm-username">Username</label>
            <div className="adm-input-wrap">
              <FiUser aria-hidden="true" />
              <input
                id="adm-username"
                className="adm-input"
                type="text"
                autoComplete="username"
                placeholder="Enter username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
            </div>
          </div>

          <div className="adm-field">
            <label htmlFor="adm-password">Password</label>
            <div className="adm-input-wrap">
              <FiLock aria-hidden="true" />
              <input
                id="adm-password"
                className="adm-input"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                className="adm-input-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button type="submit" className="adm-btn adm-btn--primary adm-btn--lg adm-btn--block">
            <FiShield aria-hidden="true" /> Sign in
          </button>

          <div className="adm-demo-panel">
            <div className="adm-demo-title">Demo logins · click to auto-fill</div>
            <div className="adm-demo-list">
              {DEMO_LOGINS.map((login) => (
                <button
                  key={login.username}
                  type="button"
                  className="adm-demo-row"
                  onClick={() => fillLogin(login)}
                  title={login.hint}
                >
                  <span className={`adm-demo-role adm-demo-role--${login.role}`}>
                    {login.role === "platform" ? (
                      <>
                        <FiShield aria-hidden="true" /> Platform
                      </>
                    ) : (
                      <>
                        <FiBriefcase aria-hidden="true" /> Tenant
                      </>
                    )}
                  </span>
                  <span className="adm-demo-name">{login.label}</span>
                  <code>{login.username}</code>
                  <code>{login.password}</code>
                </button>
              ))}
            </div>
          </div>

          <Link to="/" className="adm-login-back">
            <FiArrowLeft aria-hidden="true" /> Back to store
          </Link>
        </form>
      </section>
    </div>
  );
}

export default function AdminGate() {
  const [session, setSession] = useState(() => getSession());
  const location = useLocation();

  useEffect(() => {
    const sync = () => setSession(getSession());
    window.addEventListener(AUTH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUTH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (!session) {
    return <AdminLogin onLogin={() => setSession(getSession())} />;
  }

  if (location.pathname === "/admin" || location.pathname === "/admin/") {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <AdminProvider>
      <Outlet />
    </AdminProvider>
  );
}
