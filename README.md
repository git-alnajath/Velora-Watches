# VELORA — Watch Store (React + Vite)

A modern watch-store front end built with **React 19**, **Vite 7** and **React Router**.

## Brand

**VELORA** — *Timeless by Design.*

- Logo: `src/assets/images/brand/velora-logo.svg`
- Favicon: `public/velora.svg`
- Brand colours: deep charcoal `#141414` + champagne gold `#c9a24b`
- Typography: Playfair Display (headings), Poppins (body), Dancing Script (Evening Edit accent)

All product illustrations and category banners are original VELORA artwork generated in-house.

## Features

- Home page with hero carousel, split hero, promo tiles
- Collection pages: Men, Women, Analog, Smart, Premium, New Arrivals, Sale, Bestsellers
- Product cards with cart & wishlist (stored in `localStorage`)
- Cart with quantity controls and order summary
- Wishlist page
- Login / Register screen
- Multi-tenant Admin platform (`/admin`): one UI for many e-commerce tenants (watches, apparel, groceries, fabrics…), each with its own catalogue, product types, orders, customers and settings
- Responsive layout

## Project structure

```
src/
  assets/images/
    brand/                 logo
    banners/               hero, category and promo banners
    products/              generated product illustrations
      analog/ bestsellers/ men/ new-arrivals/ premium/ sale/ smart/ women/
  components/
    layout/                Navbar, CategoriesMenu, Footer
    home/                  BannerCarousel, Hero, PromoTiles
    product/               ProductCard
    cart/                  CartItems
    wishlist/              WishlistItems
    auth/                  Auth
    sections/              PageHero, OfferCarousel, ImageCarousel, PromoPair
  admin/                   Multi-tenant admin platform (code-split, own layout & styles)
    AdminGate.jsx          login (platform + tenant accounts) and session guard
    AdminContext.jsx       resolves effective tenant scope (tenant login = own tenant only)
    AdminLayout.jsx        sidebar, topbar, scope switcher (platform only), sign out
    TenantRequired.jsx     prompt shown when a platform admin has no tenant selected
    Dashboard.jsx          platform overview across tenants + per-tenant dashboard
    Tenants.jsx            platform-only tenant registry (create/edit/suspend/reset/delete)
    TypeLibrary.jsx        platform-only library of product-type templates
    Products.jsx           type-aware catalogue, dynamic add/edit modal
    ProductTypes.jsx       per-tenant product types (units, pricing mode, attributes, size chart)
    Orders.jsx             tenant-scoped order list, status pipeline, order detail modal
    Customers.jsx          tenant-scoped customers, spend tiers, registered accounts
    Settings.jsx           tenant store info, own admin credentials, reset tenant data
    adminStore.js          auth, sessions, demo logins (swap for API calls later)
    lib/                   tenant registry, seeds, templates, unit families, tenant store
    admin.css              scoped `.adm-*` styles
  data/                    product data per collection
  pages/                   one component per route
  utils/
    tenantKeys.js          per-tenant localStorage key helpers
    productOverrides.js    admin edits/custom products applied on storefront (t_velora)
    orders.js              order store shared by checkout & admin (tenant-aware)
  themes.js                per-category colour themes
  index.css                global tokens and base styles
  App.jsx                  routes (storefront + lazy-loaded /admin)
```

## Admin platform (multi-tenant, frontend-only demo)

Open **`http://localhost:5173/Velora-Watches/admin`** (it is also linked as *Admin* in the
footer). The same UI serves a **platform admin** and every **tenant admin**.

### Demo accounts

| Role     | Store / purpose        | Username   | Password     | Tenant              |
| -------- | ---------------------- | ---------- | ------------ | ------------------- |
| Platform | All stores overview    | `platform` | `velora@2026` | — (can pick any)   |
| Tenant   | Velora Watches         | `admin`    | `velora123`  | `t_velora`          |
| Tenant   | Aura Apparel (sizes)   | `aura`     | `aura123`    | `t_aura`            |
| Tenant   | Nila Spice Mart (kg/g) | `nila`     | `nila123`    | `t_nila`            |
| Tenant   | Weave & Co Fabrics (m) | `weave`    | `weave123`   | `t_weave`           |

The login screen lists these as one-click demo chips. Each tenant admin can change their own
username/password in **Settings**; the platform admin can restore the default demo logins from
**Tenants**.

### Roles and tenant scope

- **Platform admin** sees *Overview, Tenants, Type library* plus the full workspace
  (Dashboard, Products, Orders, Customers, Product types, Settings) for whichever tenant is
  selected in the top-bar scope switcher. Without a selected tenant those workspace pages show
  a "Select a tenant" prompt. Platform admins can:
  - create tenants (name, slug, owner, plan, branding colour, one or more product-type
    templates, generated tenant admin login with a suggested password),
  - edit tenant details, suspend/activate (suspended tenants cannot sign in), open a tenant's
    workspace, reset a tenant's data, delete a tenant and all its storage keys
    (`t_velora` cannot be suspended or deleted),
  - browse the **Type library** of reusable templates and see which tenants use each one.
- **Tenant admin** is locked to their own tenant: the session's `tenantId` is the only source
  of scope (no tenant selector, no client-supplied tenant filter). They see only their own
  products, product types, orders, customers and settings; `/admin/tenants` and
  `/admin/type-library` redirect to their dashboard. The *View storefront* link is shown only
  for Velora Watches (`t_velora`).

> **Security caveat:** with no backend, tenant isolation is a UI-level boundary over the
> browser's `localStorage` — it is not real access control. When the backend exists, the API
> must derive the tenant from the authenticated token and filter every query server-side;
> replace the helpers in `src/admin/adminStore.js`, `src/admin/lib/tenantStore.js`,
> `src/utils/orders.js` and `src/utils/productOverrides.js` with API calls; the UI stays the same.

### Storage keys

- Tenant registry: `velora.tenants.v1`
- Admin users: `velora.auth.users.v2` · session: `velora.admin.session.v2`
- Platform active scope (per tab): `sessionStorage` → `velora.platform.activeTenant.v1`
- Per-tenant data: `velora.t.<tenantId>.<module>.v1` for `types`, `products`, `orders`,
  `customers`, `settings` (e.g. `velora.t.t_aura.products.v1`). `t_velora` keys match the
  storefront wrappers (`PRODUCT_OVERRIDES_KEY`, `ORDERS_KEY`); legacy
  `velora.admin.*.v1` keys are migrated once.

### Product types, units and variants

Each tenant can sell several product types, and every type defines how its products are
priced:

- **Unit family** — count/pieces (`pc`, pair, set…), weight (`g`, `kg`), length (`m`, `cm`),
  volume, area — with a base unit used for normalising quantities.
- **Pricing mode** — `simple` (one price/stock per product, e.g. watches, electronics),
  `size` (size chart with measurement columns/rows and per-size price + stock, e.g. apparel),
  `unit` (pack/option list with quantity in the base unit and per-option price + stock, e.g.
  250 g / 500 g / 1 kg rice, 1 m / 2 m fabric).
- **Attributes** — tenant-defined fields (select with options, or text) with optional
  required flag; product forms render and validate them from the type.
- **Templates** — Watches, Dresses & Apparel, Grocery & Staples, Fabrics & Textiles,
  Electronics & Gadgets, or blank/copy. New tenants start with cloned templates and an empty
  catalogue; product types can be duplicated; once a type is a system type or has products the
  structure (unit family, base unit, pricing mode) is locked, while labels/options/attributes
  stay editable. Types in use cannot be deleted.

### Pages

- **Dashboard** — platform overview (KPIs, revenue by tenant, latest orders across tenants,
  tenant performance table with *Open*) or a per-tenant dashboard (revenue, catalogue value,
  live products, customers, catalogue by type, price bands, recent orders, quick actions).
- **Products** — search/filter by type and status, add products with a type-aware modal
  (upload image or paste URL, variant prices/stock, dynamic attributes), edit, hide/restore,
  delete, reset catalogue. For `t_velora`, edits are applied to the storefront immediately
  via `applyProductOverrides()`; orders placed on the storefront checkout land in
  `t_velora` only.
- **Orders / Customers / Settings** — strictly tenant-scoped equivalents of the earlier
  single-tenant pages, including status updates, spend tiers and own-credential changes.

> Everything is stored in this browser's `localStorage`; the "Reset" actions re-seed a single
> tenant from its templates without touching other tenants.

## Run locally

```bash
npm install
npm run dev
```

Then open:

```
http://localhost:5173/Velora-Watches/
```

> The app uses `base: '/Velora-Watches/'` in `vite.config.js` and
> `basename="/Velora-Watches"` in `src/App.jsx`, so it must be opened under the
> `/Velora-Watches/` path (not at the root URL).

## Build

```bash
npm run build
npm run preview
```

## Tech stack

- React 19 + Vite 7
- React Router DOM 7
- Swiper (home hero carousel)
- React Icons + Font Awesome
