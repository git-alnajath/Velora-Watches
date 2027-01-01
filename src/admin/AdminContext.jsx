import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AUTH_EVENT, SESSION_KEY, getSession } from "./adminStore";
import { TENANTS_EVENT, getTenant, readTenants } from "./lib/tenants";
import { ensureAllSeeds, ensureTenantSeed } from "./lib/seed";

const PLATFORM_TENANT_KEY = "velora.platform.activeTenant.v1";

const AdminContext = createContext(null);

function readPlatformTenant() {
  try {
    return sessionStorage.getItem(PLATFORM_TENANT_KEY) || null;
  } catch {
    return null;
  }
}

function writePlatformTenant(tenantId) {
  try {
    if (tenantId) sessionStorage.setItem(PLATFORM_TENANT_KEY, tenantId);
    else sessionStorage.removeItem(PLATFORM_TENANT_KEY);
  } catch {
    // ignore session storage issues
  }
}

/**
 * Resolves the effective tenant scope for every admin module.
 *  - tenant logins: scope === session.tenantId, always. Switchers/URLs cannot change it.
 *  - platform logins: scope === the tenant picked in the platform scope switcher (or null = overview).
 */
export function AdminProvider({ children }) {
  const [session, setSession] = useState(() => getSession());
  const [tenants, setTenants] = useState(() => readTenants());
  const [platformTenantId, setPlatformTenantId] = useState(() => readPlatformTenant());

  const refresh = useCallback(() => {
    setSession(getSession());
    setTenants(readTenants());
  }, []);

  useEffect(() => {
    ensureAllSeeds();
    const onStorage = (event) => {
      if (
        !event.key ||
        event.key === SESSION_KEY ||
        event.key === TENANTS_EVENT ||
        event.key === "velora.tenants.v1" ||
        event.key === "velora.auth.users.v2"
      ) {
        refresh();
      }
    };
    window.addEventListener(AUTH_EVENT, refresh);
    window.addEventListener(TENANTS_EVENT, refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(AUTH_EVENT, refresh);
      window.removeEventListener(TENANTS_EVENT, refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, [refresh]);

  const isPlatform = session?.role === "platform";

  // Platform selection must always point at an existing tenant.
  useEffect(() => {
    if (!isPlatform) return;
    if (platformTenantId && !getTenant(platformTenantId)) {
      setPlatformTenantId(null);
      writePlatformTenant(null);
    }
  }, [isPlatform, platformTenantId]);

  // Effective scope: tenant logins are pinned to their own tenant id from the session.
  const tenantId = session ? (isPlatform ? platformTenantId : session.tenantId) : null;

  useEffect(() => {
    if (tenantId) ensureTenantSeed(tenantId);
  }, [tenantId]);

  const setActiveTenant = useCallback((id) => {
    const current = getSession();
    // Hard guard: tenant accounts can never switch or read another tenant.
    if (!current || current.role !== "platform") return false;
    if (id && !getTenant(id)) return false;
    setPlatformTenantId(id || null);
    writePlatformTenant(id || null);
    return true;
  }, []);

  const activeTenant = useMemo(
    () => (tenantId ? tenants.find((tenant) => tenant.id === tenantId) || getTenant(tenantId) : null),
    [tenantId, tenants]
  );

  const value = useMemo(
    () => ({
      session,
      isPlatform,
      role: session?.role || null,
      tenantId,
      activeTenant,
      tenants,
      setActiveTenant,
      refresh,
      refreshTenants: refresh,
    }),
    [session, isPlatform, tenantId, activeTenant, tenants, setActiveTenant, refresh]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) throw new Error("useAdmin must be used inside AdminProvider");
  return context;
}
