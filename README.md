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
  data/                    product data per collection
  pages/                   one component per route
  themes.js                per-category colour themes
  index.css                global tokens and base styles
  App.jsx                  routes
```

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
