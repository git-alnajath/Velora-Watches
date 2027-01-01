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
import { useAdmin } from "./AdminContext";
import TenantRequired from "./TenantRequired";
import { changeOwnCredentials } from "./adminStore";
import { formatDate } from "./lib/units";
import {
  readTenantSettings,
  resetTenantData,
  saveTenantSettings,
} from "./lib/tenantStore";
import { STOREFRONT_TENANT_ID, tenantKey } from "../utils/tenantKeys";

const formFromSettings = (s) => ({
  storeName: s.storeName || "",
  tagline: s.tagline || "",
  supportEmail: s.supportEmail || "",
  supportPhone: s.supportPhone || "",
  announcement: s.announcement || "",
  currency: s.currency || "₹",
  taxRate: String(s.taxRate ?? 0),
});

export default function Settings() {
  const { session, tenantId, activeTenant, isPlatform } = useAdmin();

  const [settings, setSettings] = useState(() => (tenantId ? readTenantSettings(tenantId) : null));
  const [storeForm, setStoreForm] = useState(() => (tenantId ? formFromSettings(readTenantSettings(tenantId)) : null));
  const [storeError, setStoreError] = useState("");
  const [accessForm, setAccessForm] = useState({ username: session?.user || "", newPass: "", confirmPass: "" });
  const [accessError, setAccessError] = useState("");
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  useEffect(() => {
    if (!tenantId) {
      setSettings(null);
      setStoreForm(null);
      return;
    }
    const fresh = readTenantSettings(tenantId);
    setSettings(fresh);
    setStoreForm(formFromSettings(fresh));
    setStoreError("");
  }, [tenantId]);

  const showToast = (message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2600);
  };

  const updateStore = (field, value) => setStoreForm((prev) => ({ ...prev, [field]: value }));
  const updateAccess = (field, value) => setAccessForm((prev) => ({ ...prev, [field]: value }));

  if (!tenantId || !settings || !storeForm) {
    return <TenantRequired moduleName="Settings" />;
  }

  const storeName = activeTenant?.name || "this tenant";
  const isVelora = tenantId === STOREFRONT_TENANT_ID;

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
    const next = saveTenantSettings(tenantId, {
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
    showToast("Store settings saved for this tenant");
  };

  const handleSaveAccess = (event) => {
    event.preventDefault();
    const username = accessForm.username.trim();
    if (!username) {
      setAccessError("Username is required.");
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
    const result = changeOwnCredentials({
      newUsername: username,
      newPassword: accessForm.newPass || undefined,
    });
    if (!result.ok) {
      setAccessError(result.error || "Could not update credentials.");
      return;
    }
    setAccessError("");
    setAccessForm({ username, newPass: "", confirmPass: "" });
    showToast(accessForm.newPass ? "Credentials updated" : "Username updated");
  };

  const handleResetTenant = () => {
    const message = isVelora
      ? "Reset Velora's workspace? Product edits, custom products, orders, product types and store settings for Velora return to defaults. Other tenants and registered storefront accounts are not touched."
      : `Reset ${storeName}'s workspace? Its products, product types, orders and store settings return to defaults. Other tenants are not affected.`;
    if (!window.confirm(message)) return;
    resetTenantData(tenantId);
    const fresh = readTenantSettings(tenantId);
    setSettings(fresh);
    setStoreForm(formFromSettings(fresh));
    setStoreError("");
    setAccessError("");
    showToast(`${storeName} workspace reset to defaults`);
  };

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Settings</h2>
          <p>
            Store information and admin access for <strong>{storeName}</strong>. Values are saved
            under this tenant&apos;s own storage keys.
          </p>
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
                <h3 className="adm-card-title">Your admin access</h3>
                <p className="adm-card-sub">
                  {isPlatform
                    ? "Changes the platform admin account you are signed in with"
                    : `Changes the login for ${storeName}`}
                </p>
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
                  value={accessForm.username}
                  onChange={(event) => updateAccess("username", event.target.value)}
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
                <h3 className="adm-card-title">Where this data lives</h3>
                <p className="adm-card-sub">Tenant-scoped keys in this browser</p>
              </div>
            </div>
            <div className="adm-card-body">
              <div className="adm-note">
                <FiInfo aria-hidden="true" />
                <span>
                  This tenant&apos;s modules are stored under{" "}
                  <code>{tenantKey(tenantId, "<module>")}</code> (products, types, orders, customers,
                  settings). The admin panel is frontend-only: when the backend is ready, the helpers
                  in <code>src/admin/lib/tenantStore.js</code> should be replaced by API calls that
                  derive the tenant from the authenticated token — never from client input.
                </span>
              </div>
              {activeTenant && (
                <div className="adm-kv-list" style={{ marginTop: 12 }}>
                  <div>
                    <span>Tenant</span>
                    <strong>{activeTenant.name}</strong>
                  </div>
                  <div>
                    <span>Tenant ID</span>
                    <code>{activeTenant.id}</code>
                  </div>
                  <div>
                    <span>Plan</span>
                    <strong>{activeTenant.plan}</strong>
                  </div>
                  <div>
                    <span>Created</span>
                    <strong>{formatDate(activeTenant.createdAt)}</strong>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      <section className="adm-card">
        <div className="adm-card-head" style={{ paddingBottom: 4 }}>
          <div>
            <h3 className="adm-card-title">Reset this tenant</h3>
            <p className="adm-card-sub">
              Only {storeName}&apos;s workspace is reset — every other tenant is untouched
            </p>
          </div>
        </div>
        <div className="adm-card-body">
          <div className="adm-danger-zone">
            <div>
              <strong>Reset {storeName} workspace</strong>
              <p>
                Restores this tenant&apos;s product types, catalogue, orders and store settings to
                their starting values. Admin logins and other tenants are not affected.
              </p>
            </div>
            <button type="button" className="adm-btn adm-btn--danger" onClick={handleResetTenant}>
              <FiRotateCcw aria-hidden="true" /> Reset {isVelora ? "Velora" : "tenant"} workspace
            </button>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginTop: 14,
              fontSize: 12.5,
              color: "#8a8377",
            }}
          >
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
