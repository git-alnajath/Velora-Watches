import React from "react";
import "./PageHero.css";
import defaultBg from "../../assets/images/banners/hero-collection.jpg";

export default function PageHero({
  eyebrow = "Velora Collection",
  title,
  description,
  background = defaultBg,
  ctaLabel = "Shop the Collection",
  ctaTarget = "collection-grid",
}) {
  return (
    <section className="page-hero" style={{ backgroundImage: `url(${background})` }}>
      <div className="page-hero-overlay">
        <div className="page-hero-content">
          <span className="page-hero-eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
          {ctaLabel && (
            <a href={`#${ctaTarget}`} className="page-hero-cta">
              {ctaLabel}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
