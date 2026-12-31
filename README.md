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
- Dedicated Admin panel (`/admin`) with dashboard, products, orders, customers and settings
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
  admin/                   Admin console (code-split, own layout & styles)
    AdminGate.jsx          admin login + session guard
    AdminLayout.jsx        sidebar, topbar, sign out
    Dashboard.jsx          KPIs, collection & price charts, recent orders
    Products.jsx           catalogue table, add/edit/hide/delete, image upload
    Orders.jsx             order list, status pipeline, order detail modal
    Customers.jsx          customers, spend tiers, registered accounts
    Settings.jsx           store info, admin credentials, reset demo data
    adminStore.js          demo data helpers (swap for API calls later)
    admin.css              scoped `.adm-*` styles
  data/                    product data per collection
  pages/                   one component per route
  utils/
    productOverrides.js    admin edits/custom products applied on storefront
    orders.js              order store shared by checkout & admin
  themes.js                per-category colour themes
  index.css                global tokens and base styles
  App.jsx                  routes (storefront + lazy-loaded /admin)
```

## Admin panel (frontend-only demo)

Open **`http://localhost:5173/Velora-Watches/admin`** (it is also linked as *Admin* in the
footer). Demo credentials: **`admin` / `velora123`** — change them in Settings.

- **Dashboard** — revenue, catalogue value, live products, customers, cart/wishlist stats,
  collection split, price distribution and recent orders.
- **Products** — search/filter/paginate the 382-product catalogue, add custom products
  (upload an image or paste a URL), edit name/price/badge/description, hide/restore or delete.
  Edits are applied to the storefront immediately via `applyProductOverrides()`.
- **Orders** — sample orders plus real orders placed from the Cart checkout; open an order
  to view items/address and update its status.
- **Customers** — order history, spend tiers (VIP / Loyal / Active / New) and accounts
  registered on the storefront.
- **Settings** — store details, admin username/password and a *Reset demo data* action.

> Everything is stored in this browser's `localStorage` — there is no backend yet and the
> login is a demo check, not real security. When the backend is ready, replace the helpers in
> `src/admin/adminStore.js`, `src/utils/orders.js` and `src/utils/productOverrides.js` with
> API calls; the UI stays the same.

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
