// Admin authentication + shared formatting for the multi-tenant demo console.
// Users are stored in this browser only (frontend demo — not real security).

import { formatINR, formatCompactINR, formatDate, initials } from "./lib/units";
import { getTenant, readTenants } from "./lib/tenants";
import { ensureAllSeeds } from "./lib/seed";

export { formatINR, formatCompactINR, formatDate, initials };

export const AUTH_KEY = "velora.auth.users.v2";
export const SESSION_KEY = "velora.admin.session.v2";
export const AUTH_EVENT = "veloraAdminAuth";

export const DEMO_LOGINS = [
  {
    role: "platform",
    label: "Platform admin",
    username: "platform",
    password: "velora@2026",
    tenantId: null,
    hint: "All tenants · type library · tenancy controls",
  },
  {
    role: "tenant",
    label: "Velora Watches",
    username: "admin",
    password: "velora123",
    tenantId: "t_velora",
    hint: "Watch catalogue · connected storefront",
  },
  {
    role: "tenant",
    label: "Aura Apparel",
    username: "aura",
    password: "aura123",
    tenantId: "t_aura",
    hint: "Dresses & apparel · size charts",
  },
  {
    role: "tenant",
    label: "Nila Spice Mart",
    username: "nila",
    password: "nila123",
    tenantId: "t_nila",
    hint: "Grocery · weight pack options",
  },
  {
    role: "tenant",
    label: "Weave & Co Fabrics",
    username: "weave",
    password: "weave123",
    tenantId: "t_weave",
    hint: "Fabrics · metre cuts",
  },
];

const defaultUsers = () =>
  DEMO_LOGINS.map((login) => ({
    username: login.username,
    password: login.password,
    role: login.role,
    tenantId: login.tenantId,
    name: login.role === "platform" ? "Platform admin" : `${login.label} admin`,
    label: login.label,
  }));

export function readAuthUsers() {
  try {
    const raw = JSON.parse(localStorage.getItem(AUTH_KEY) || "null");
    if (Array.isArray(raw) && raw.length) return raw;
  } catch {
    // fall through to seed
  }
  const seeded = defaultUsers();
  try {
    localStorage.setItem(AUTH_KEY, JSON.stringify(seeded));
  } catch {
    // storage unavailable
  }
  return seeded;
}

function writeAuthUsers(users) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(users));
}

export function getTenantUser(tenantId) {
  return (
    readAuthUsers().find((user) => user.role === "tenant" && user.tenantId === tenantId) ||
    null
  );
}

export function isUsernameTaken(username, except = null) {
  const needle = String(username || "").trim().toLowerCase();
  return readAuthUsers().some((user) => {
    if (except && user.username.toLowerCase() === except.toLowerCase()) return false;
    return user.username.toLowerCase() === needle;
  });
}

// ------------------------------------------------------------------ session
export function getSession() {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (!raw || !raw.user || !raw.role) return null;
    if (raw.role === "platform") {
      const user = readAuthUsers().find(
        (item) => item.role === "platform" && item.username.toLowerCase() === String(raw.user).toLowerCase()
      );
      if (!user) return null;
      return { ...raw, role: "platform", tenantId: null };
    }
    if (raw.role === "tenant") {
      if (!raw.tenantId) return null;
      const tenant = getTenant(raw.tenantId);
      if (!tenant || tenant.status !== "active") return null;
      const user = readAuthUsers().find(
        (item) =>
          item.role === "tenant" &&
          item.tenantId === raw.tenantId &&
          item.username.toLowerCase() === String(raw.user).toLowerCase()
      );
      if (!user) return null;
      // Scope is always taken from the stored tenant user, never from switcher state or URLs.
      return { ...raw, role: "tenant", tenantId: user.tenantId };
    }
    return null;
  } catch {
    return null;
  }
}

export function loginAdmin(username, password) {
  const input = String(username || "").trim();
  if (!input || !password) return { ok: false, error: "Enter your username and password." };

  const users = readAuthUsers();
  const user = users.find((item) => item.username.toLowerCase() === input.toLowerCase());
  if (!user) return { ok: false, error: "No admin account matches that username." };
  if (user.password !== password) {
    return { ok: false, error: "Incorrect password. Use one of the demo logins below." };
  }

  if (user.role === "tenant") {
    const tenant = getTenant(user.tenantId);
    if (!tenant) return { ok: false, error: "This tenant no longer exists on the platform." };
    if (tenant.status !== "active") {
      return { ok: false, error: `${tenant.name} is suspended. Contact the platform admin.` };
    }
  }

  const session = {
    user: user.username,
    role: user.role === "platform" ? "platform" : "tenant",
    tenantId: user.role === "tenant" ? user.tenantId : null,
    name: user.name || user.username,
    at: new Date().toISOString(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(AUTH_EVENT));
  return { ok: true, session };
}

export function logoutAdmin() {
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event(AUTH_EVENT));
}

/** Change the credentials of the signed-in account (platform or tenant). */
export function changeOwnCredentials({ newUsername, newPassword }) {
  const session = getSession();
  if (!session) return { ok: false, error: "Your session has expired. Sign in again." };

  const users = readAuthUsers();
  const index = users.findIndex(
    (user) =>
      user.role === session.role &&
      user.username.toLowerCase() === session.user.toLowerCase() &&
      (session.role === "platform" || user.tenantId === session.tenantId)
  );
  if (index === -1) return { ok: false, error: "Account not found." };

  const current = users[index];
  const username = String(newUsername || current.username).trim();
  if (!username) return { ok: false, error: "Username is required." };
  if (username.length < 3) return { ok: false, error: "Username must be at least 3 characters." };
  if (isUsernameTaken(username, current.username)) {
    return { ok: false, error: `The username "${username}" is already in use.` };
  }
  if (newPassword && String(newPassword).length < 4) {
    return { ok: false, error: "New password must be at least 4 characters." };
  }

  const nextUser = {
    ...current,
    username,
    password: newPassword ? String(newPassword) : current.password,
  };
  users[index] = nextUser;
  writeAuthUsers(users);

  const nextSession = { ...session, user: username, at: new Date().toISOString() };
  localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
  window.dispatchEvent(new Event(AUTH_EVENT));
  return { ok: true, session: nextSession };
}

// ------------------------------------------------------------------ tenant user accounts
export function generateTenantUsername(slug, name, tenantId) {
  const taken = new Set(readAuthUsers().map((user) => user.username.toLowerCase()));
  const base =
    String(slug || name || tenantId)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 16) || "tenant";
  let candidate = base;
  let suffix = 1;
  while (taken.has(candidate)) {
    candidate = `${base}${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export function addTenantUser({ tenantId, username, password, label, name }) {
  const clean = String(username || "").trim().toLowerCase();
  if (!clean) return { ok: false, error: "Tenant username is required." };
  if (!/^[a-z0-9._-]{3,24}$/.test(clean)) {
    return { ok: false, error: "Username must be 3–24 characters (letters, numbers, . _ -)." };
  }
  if (isUsernameTaken(clean)) return { ok: false, error: `The username "${clean}" is already taken.` };
  if (!password || String(password).length < 4) {
    return { ok: false, error: "Tenant password must be at least 4 characters." };
  }
  const users = readAuthUsers();
  users.push({
    username: clean,
    password: String(password),
    role: "tenant",
    tenantId,
    name: name || `${label || tenantId} admin`,
    label: label || tenantId,
  });
  writeAuthUsers(users);
  return { ok: true, username: clean };
}

export function removeTenantUsers(tenantId) {
  const users = readAuthUsers();
  const next = users.filter((user) => !(user.role === "tenant" && user.tenantId === tenantId));
  writeAuthUsers(next);
}

export function resetAuthToDefaults() {
  const current = readAuthUsers();
  const defaults = defaultUsers();
  const next = [defaults.find((user) => user.role === "platform")];
  readTenants().forEach((tenant) => {
    const demoUser = defaults.find((user) => user.role === "tenant" && user.tenantId === tenant.id);
    if (demoUser) {
      next.push(demoUser);
      return;
    }
    const existing = current.find((user) => user.role === "tenant" && user.tenantId === tenant.id);
    if (existing) next.push(existing);
  });
  const seen = new Set();
  const unique = next.filter((user) => {
    if (!user) return false;
    const key = user.username.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  writeAuthUsers(unique);
  window.dispatchEvent(new Event(AUTH_EVENT));
}

/** Used by the platform Tenants page for display only. */
export function tenantLoginSummary(tenantId) {
  const user = getTenantUser(tenantId);
  const tenant = readTenants().find((item) => item.id === tenantId);
  return { username: user?.username || null, demoPassword: tenant?.demo ? DEMO_LOGINS.find((d) => d.tenantId === tenantId)?.password : null };
}

// Make sure every seeded tenant has a working workspace as soon as admin code loads.
ensureAllSeeds();

// Keep the old default-settings export shape alive for any external imports.
export const DEFAULT_SETTINGS = { adminUser: "admin", adminPass: "velora123" };
