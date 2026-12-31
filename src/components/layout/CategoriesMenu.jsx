import React from "react";
import { NavLink } from "react-router-dom";
import "./CategoriesMenu.css";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/Sales", label: "Sale" },
  { to: "/Bestsellars", label: "Bestsellers" },
  { to: "/AnalogWatches", label: "Analog Watches" },
  { to: "/SmartWatches", label: "Smart Watches" },
  { to: "/NewArrivals", label: "New Arrivals" },
  { to: "/Men", label: "Men" },
  { to: "/Women", label: "Women" },
  { to: "/PremiumWatches", label: "Premium Watches" },
];

export default function CategoriesMenu() {
  return (
    <nav className="categories-menu" aria-label="Categories">
      <div className="categories-inner">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) => `menu-link${isActive ? " active" : ""}`}
          >
            {link.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
