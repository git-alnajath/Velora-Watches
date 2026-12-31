import React, { useEffect, useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import {
  FiArrowLeft,
  FiCheck,
  FiEye,
  FiEyeOff,
  FiLock,
  FiShield,
  FiUser,
} from "react-icons/fi";
import "./admin.css";
import veloraLogo from "../assets/images/brand/velora-logo.svg";
import {
  DEFAULT_SETTINGS,
  getSession,
  loginAdmin,
  readAdminSettings,
} from "./adminStore";

function AdminLogin({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const settings = readAdminSettings();
  const isDefaultCreds =
    settings.adminUser === DEFAULT_SETTINGS.adminUser &&
    settings.adminPass === DEFAULT_SETTINGS.adminPass;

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

  const fillDemo = () => {
    setUsername(DEFAULT_SETTINGS.adminUser);
    setPassword(DEFAULT_SETTINGS.adminPass);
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
          <small>Admin Console</small>
          <h1>Run your store from one calm place.</h1>
          <p>
            Manage the Velora catalogue, follow orders and keep an eye on your
            customers — all from a dedicated dashboard built for the brand.
          </p>
          <ul>
            <li>
              <FiCheck aria-hidden="true" /> Product edits go live on the storefront
            </li>
            <li>
              <FiCheck aria-hidden="true" /> Order pipeline from checkout to delivery
            </li>
            <li>
              <FiCheck aria-hidden="true" /> Customer insights at a glance
            </li>
          </ul>
        </div>

        <div className="adm-login-foot">© {new Date().getFullYear()} VELORA · Timeless by Design</div>
      </aside>

      <section className="adm-login-panel">
        <form className="adm-login-form" onSubmit={handleSubmit} noValidate>
          <h2>Admin sign in</h2>
          <p>Use your administrator credentials to open the dashboard.</p>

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
            <FiShield aria-hidden="true" /> Sign in to dashboard
          </button>

          {isDefaultCreds && (
            <div className="adm-demo-hint">
              <span>
                Demo login <code>{DEFAULT_SETTINGS.adminUser}</code>
                <code>{DEFAULT_SETTINGS.adminPass}</code>
              </span>
              <button type="button" onClick={fillDemo}>
                Auto-fill
              </button>
            </div>
          )}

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
    window.addEventListener("veloraAdminAuth", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("veloraAdminAuth", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (!session) {
    return <AdminLogin onLogin={() => setSession(getSession())} />;
  }

  if (location.pathname === "/admin" || location.pathname === "/admin/") {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <Outlet />;
}
