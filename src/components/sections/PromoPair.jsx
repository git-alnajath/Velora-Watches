import React from "react";
import { Link } from "react-router-dom";
import "./PromoPair.css";

/** Two portrait promo cards shown side by side (Sale page). */
export default function PromoPair({ items = [] }) {
  return (
    <section className="promo-pair" aria-label="Featured promotions">
      <div className="promo-pair-grid">
        {items.map((item) => (
          <Link to={item.to} key={item.alt} className="promo-pair-card">
            <img src={item.img} alt={item.alt} />
          </Link>
        ))}
      </div>
    </section>
  );
}
