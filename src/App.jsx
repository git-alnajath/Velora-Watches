import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Auth from "./components/auth/Auth";
import Wishlist from "./pages/Wishlist";
import Cart from "./pages/Cart";
import Home from "./pages/Home";
import Sales from "./pages/Sales";
import Bestsellars from "./pages/Bestsellars";
import AnalogWatches from "./pages/AnalogWatches";
import NewArrivals from "./pages/NewArrivals";
import SmartWatches from "./pages/SmartWatches";
import Men from "./pages/Men";
import Women from "./pages/Women";
import PremiumWatches from "./pages/PremiumWatches";

// Admin console is code-split so the storefront bundle stays light.
const AdminGate = lazy(() => import("./admin/AdminGate"));
const AdminLayout = lazy(() => import("./admin/AdminLayout"));
const Dashboard = lazy(() => import("./admin/Dashboard"));
const AdminProducts = lazy(() => import("./admin/Products"));
const AdminOrders = lazy(() => import("./admin/Orders"));
const AdminCustomers = lazy(() => import("./admin/Customers"));
const AdminSettings = lazy(() => import("./admin/Settings"));
const AdminTypes = lazy(() => import("./admin/ProductTypes"));
const AdminTenants = lazy(() => import("./admin/Tenants"));
const AdminTypeLibrary = lazy(() => import("./admin/TypeLibrary"));

function AdminLoading() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#141414",
        color: "#e8c97a",
        fontFamily: "'Playfair Display', Georgia, serif",
        letterSpacing: "0.18em",
        fontSize: 14,
        textTransform: "uppercase",
      }}
    >
      Loading Velora Admin…
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter basename="/Velora-Watches">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/Auth" element={<Auth />} />
        <Route path="/Cart" element={<Cart />} />
        <Route path="/Wishlist" element={<Wishlist />} />
        <Route path="/Sales" element={<Sales />} />
        <Route path="/Bestsellars" element={<Bestsellars />} />
        <Route path="/AnalogWatches" element={<AnalogWatches />} />
        <Route path="/SmartWatches" element={<SmartWatches />} />
        <Route path="/NewArrivals" element={<NewArrivals />} />
        <Route path="/Men" element={<Men />} />
        <Route path="/Women" element={<Women />} />
        <Route path="/PremiumWatches" element={<PremiumWatches />} />

        {/* Admin console — frontend only, data persisted in localStorage */}
        <Route
          path="/admin"
          element={
            <Suspense fallback={<AdminLoading />}>
              <AdminGate />
            </Suspense>
          }
        >
          <Route element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="types" element={<AdminTypes />} />
            <Route path="settings" element={<AdminSettings />} />
            {/* Platform-only pages redirect tenant accounts to their own dashboard */}
            <Route path="tenants" element={<AdminTenants />} />
            <Route path="type-library" element={<AdminTypeLibrary />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
