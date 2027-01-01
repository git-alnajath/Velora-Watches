import React from "react";
import { Link } from "react-router-dom";
import { FiBriefcase } from "react-icons/fi";
import { useAdmin } from "./AdminContext";

/** Shown when a platform admin opens a tenant module before picking a tenant scope. */
export default function TenantRequired({ moduleName = "this module" }) {
  const { isPlatform } = useAdmin();
  return (
    <div className="adm-card">
      <div className="adm-empty">
        <FiBriefcase aria-hidden="true" />
        <strong>Select a tenant to open {moduleName}</strong>
        <p>
          {isPlatform
            ? "Pick a tenant in the scope switcher at the top of the page. Every module below then shows only that tenant's data."
            : "No tenant is linked to this account. Contact the platform admin."}
        </p>
        {isPlatform && (
          <Link to="/admin/tenants" className="adm-btn adm-btn--primary adm-btn--sm" style={{ marginTop: 10 }}>
            Manage tenants
          </Link>
        )}
      </div>
    </div>
  );
}
