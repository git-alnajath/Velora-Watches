import React, { useEffect, useRef, useState } from "react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiDatabase,
  FiInfo,
  FiRotateCcw,
  FiSave,
  FiShield,
} from "react-icons/fi";
import "./admin.css";
import {
  DEFAULT_SETTINGS,
  SESSION_KEY,
  SETTINGS_KEY,
  getSession,
  readAdminSettings,
  saveAdminSettings,
} from "./adminStore";
import {
  ORDERS_KEY,
} from "../utils/orders";
import {
  PRODUCT_OVERRIDES_KEY,
  writeProductOverrides,
} from "../utils/productOverrides";

export default function Settings() {
  const [settings, setSettings] = useState(() => readAdminSettings());
  const [storeForm, setStoreForm] = useState(() => {
    const s = readAdminSettings();
    return {
      storeName: s.storeName,
      tagline: s.tagline,
      supportEmail: s.supportEmail,
      supportPhone: s.supportPhone,
      announcement: s.announcement,
      currency: s.currency,
      taxRate: String(s.taxRate),
    };
  });
  const [storeError, setStoreError] = useState("");
  const [accessForm, setAccessForm] = useState({
    adminUser: settings.adminUser,
    newPass: "",
    confirmPass: "",
  });
  const [accessError, setAccessError] = useState("");
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const showToast = (message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2400);
  };

  const updateStore = (field, value) => setStoreForm((prev) => ({ ...prev, [field]: value }));
  const updateAccess = (field, value) => setAccessForm((prev) => ({ ...prev, [field]: value }));

  const handleSaveStore = (event) => {
    event.preventDefault();
    const name = storeForm.storeName.trim();
    const email = storeForm.supportEmail.trim();
    const tax = Number(storeForm.taxRate);
    if (!name) {
      setStoreError("Store name is required.");
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStoreError("Enter a valid support email address.");
      return;
    }
    if (storeForm.taxRate === "" || Number.isNaN(tax) || tax < 0 || tax > 100) {
      setStoreError("Tax rate must be a number between 0 and 100.");
      return;
    }
    setStoreError("");
    const next = saveAdminSettings({
      storeName: name,
      tagline: storeForm.tagline.trim(),
      supportEmail: email,
      supportPhone: storeForm.supportPhone.trim(),
      announcement: storeForm.announcement.trim(),
      currency: storeForm.currency.trim() || "₹",
      taxRate: tax,
    });
    setSettings(next);
    setStoreForm((prev) => ({ ...prev, storeName: name, taxRate: String(tax) }));
    showToast("Store settings saved");
  };

  const handleSaveAccess = (event) => {
    event.preventDefault();
    const username = accessForm.adminUser.trim();
    if (!username) {
      setAccessError("Admin username is required.");
      return;
    }
    if (accessForm.newPass || accessForm.confirmPass) {
      if (accessForm.newPass.length < 4) {
        setAccessError("New password must be at least 4 characters.");
        return;
      }
      if (accessForm.newPass !== accessForm.confirmPass) {
        setAccessError("Passwords do not match.");
        return;
      }
    }
    setAccessError("");
    const patch = { adminUser: username };
    if (accessForm.newPass) patch.adminPass = accessForm.newPass;
    const next = saveAdminSettings(patch);
    setSettings(next);

    const session = getSession();
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, user: username }));
      window.dispatchEvent(new Event("veloraAdminAuth"));
    }

    setAccessForm({ adminUser: username, newPass: "", confirmPass: "" });
    showToast(accessForm.newPass ? "Admin credentials updated" : "Admin username updated");
  };

  const handleResetDemo = () => {
    if (
      !window.confirm(
        "Reset all demo data? Product edits, custom products, orders and settings will return to defaults. Registered storefront accounts are kept."
      )
    ) {
      return;
    }
    try {
      writeProductOverrides({ edits: {}, custom: [] });
    } catch {
      localStorage.removeItem(PRODUCT_OVERRIDES_KEY);
    }
    localStorage.removeItem(ORDERS_KEY);
    localStorage.removeItem(SETTINGS_KEY);
    window.dispatchEvent(new Event("veloraOrdersUpdated"));
    window.dispatchEvent(new Event("veloraProductsUpdated"));

    const fresh = readAdminSettings();
    setSettings(fresh);
    setStoreForm({
      storeName: fresh.storeName,
      tagline: fresh.tagline,
      supportEmail: fresh.supportEmail,
      supportPhone: fresh.supportPhone,
      announcement: fresh.announcement,
      currency: fresh.currency,
      taxRate: String(fresh.taxRate),
    });
    setAccessForm({ adminUser: fresh.adminUser, newPass: "", confirmPass: "" });
    setStoreError("");
    setAccessError("");
    showToast("Demo data reset to defaults");
  };

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Settings</h2>
          <p>Store information and administrator access for this browser.</p>
        </div>
      </div>

      <div className="adm-two-col">
        <form className="adm-card" onSubmit={handleSaveStore} noValidate>
          <div className="adm-card-head" style={{ paddingBottom: 4 }}>
            <div>
              <h3 className="adm-card-title">Store information</h3>
              <p className="adm-card-sub">Shown across invoices, emails and support replies</p>
            </div>
          </div>
          <div className="adm-card-body">
            {storeError && (
              <div className="adm-error" role="alert">
                <FiAlertCircle aria-hidden="true" /> {storeError}
              </div>
            )}
            <div className="adm-form-grid">
              <div className="adm-field">
                <label htmlFor="adm-s-name">Store name</label>
                <input
                  id="adm-s-name"
                  className="adm-input"
                  type="text"
                  value={storeForm.storeName}
                  onChange={(event) => updateStore("storeName", event.target.value)}
                />
              </div>
              <div className="adm-field">
                <label htmlFor="adm-s-tagline">Tagline</label>
                <input
                  id="adm-s-tagline"
                  className="adm-input"
                  type="text"
                  value={storeForm.tagline}
                  onChange={(event) => updateStore("tagline", event.target.value)}
                />
              </div>
              <div className="adm-field">
                <label htmlFor="adm-s-email">Support email</label>
                <input
                  id="adm-s-email"
                  className="adm-input"
                  type="email"
                  value={storeForm.supportEmail}
                  onChange={(event) => updateStore("supportEmail", event.target.value)}
                />
              </div>
              <div className="adm-field">
                <label htmlFor="adm-s-phone">Support phone</label>
                <input
                  id="adm-s-phone"
                  className="adm-input"
                  type="text"
                  value={storeForm.supportPhone}
                  onChange={(event) => updateStore("supportPhone", event.target.value)}
                />
              </div>
              <div className="adm-field">
                <label htmlFor="adm-s-currency">Currency symbol</label>
                <input
                  id="adm-s-currency"
                  className="adm-input"
                  type="text"
                  maxLength={4}
                  value={storeForm.currency}
                  onChange={(event) => updateStore("currency", event.target.value)}
                />
              </div>
              <div className="adm-field">
                <label htmlFor="adm-s-tax">Tax rate (%)</label>
                <input
                  id="adm-s-tax"
                  className="adm-input"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={storeForm.taxRate}
                  onChange={(event) => updateStore("taxRate", event.target.value)}
                />
              </div>
              <div className="adm-field adm-span-2">
                <label htmlFor="adm-s-announce">Store announcement</label>
                <textarea
                  id="adm-s-announce"
                  className="adm-textarea"
                  rows={3}
                  placeholder="e.g. Complimentary shipping on every order."
                  value={storeForm.announcement}
                  onChange={(event) => updateStore("announcement", event.target.value)}
                />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" className="adm-btn adm-btn--primary">
                <FiSave aria-hidden="true" /> Save store settings
              </button>
            </div>
          </div>
        </form>

        <div className="adm-stack">
          <form className="adm-card" onSubmit={handleSaveAccess} noValidate>
            <div className="adm-card-head" style={{ paddingBottom: 4 }}>
              <div>
                <h3 className="adm-card-title">Admin access</h3>
                <p className="adm-card-sub">Change the username and password for this panel</p>
              </div>
            </div>
            <div className="adm-card-body">
              {accessError && (
                <div className="adm-error" role="alert">
                  <FiAlertCircle aria-hidden="true" /> {accessError}
                </div>
              )}
              <div className="adm-field">
                <label htmlFor="adm-a-user">Admin username</label>
                <input
                  id="adm-a-user"
                  className="adm-input"
                  type="text"
                  autoComplete="username"
                  value={accessForm.adminUser}
                  onChange={(event) => updateAccess("adminUser", event.target.value)}
                />
              </div>
              <div className="adm-form-grid">
                <div className="adm-field">
                  <label htmlFor="adm-a-pass">New password</label>
                  <input
                    id="adm-a-pass"
                    className="adm-input"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Leave blank to keep"
                    value={accessForm.newPass}
                    onChange={(event) => updateAccess("newPass", event.target.value)}
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="adm-a-confirm">Confirm password</label>
                  <input
                    id="adm-a-confirm"
                    className="adm-input"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Repeat new password"
                    value={accessForm.confirmPass}
                    onChange={(event) => updateAccess("confirmPass", event.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button type="submit" className="adm-btn adm-btn--primary">
                  <FiShield aria-hidden="true" /> Update access
                </button>
              </div>
            </div>
          </form>

          <section className="adm-card">
            <div className="adm-card-head" style={{ paddingBottom: 4 }}>
              <div>
                <h3 className="adm-card-title">Backend roadmap</h3>
                <p className="adm-card-sub">Where real API calls plug in later</p>
              </div>
            </div>
            <div className="adm-card-body">
              <div className="adm-note">
                <FiInfo aria-hidden="true" />
                <span>
                  This admin panel is frontend-only; everything is stored in this browser&apos;s{" "}
                  <code>localStorage</code>. When the backend is ready, replace the helpers in{" "}
                  <code>src/admin/adminStore.js</code>, <code>src/utils/orders.js</code> and{" "}
                  <code>src/utils/productOverrides.js</code> with API calls — the UI stays the same.
                  Login is a demo check only and is not real security yet.
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>

      <section className="adm-card">
        <div className="adm-card-head" style={{ paddingBottom: 4 }}>
          <div>
            <h3 className="adm-card-title">Demo data</h3>
            <p className="adm-card-sub">Reset everything the admin panel keeps in this browser</p>
          </div>
        </div>
        <div className="adm-card-body">
          <div className="adm-danger-zone">
            <div>
              <strong>Reset demo data</strong>
              <p>
                Restores the original catalogue, clears product edits and custom products, resets
                orders to the sample list and returns settings (including admin login) to defaults.
                Registered storefront accounts are not touched.
              </p>
            </div>
            <button type="button" className="adm-btn adm-btn--danger" onClick={handleResetDemo}>
              <FiRotateCcw aria-hidden="true" /> Reset demo data
            </button>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14, fontSize: 12.5, color: "#8a8377" }}>
            <FiDatabase aria-hidden="true" /> Currently stored in localStorage · no server calls
          </div>
        </div>
      </section>

      {toast && (
        <div className="adm-toast" role="status">
          <FiCheckCircle aria-hidden="true" /> {toast}
        </div>
      )}
    </div>
  );
}
