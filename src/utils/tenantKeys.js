// Storage key convention for tenant-scoped data (frontend-only demo layer).
// Every tenant module reads/writes ONLY keys built from its own tenantId.

export const STOREFRONT_TENANT_ID = "t_velora";
export const TENANT_ID_PATTERN = /^t_[a-z0-9_]{2,30}$/;

export function tenantKey(tenantId, part) {
  return `velora.t.${tenantId}.${part}.v1`;
}
