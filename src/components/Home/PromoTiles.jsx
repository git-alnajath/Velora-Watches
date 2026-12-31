import React from "react";
import { Link } from "react-router-dom";
import "./PromoTiles.css";

import clocks from "../../assets/images/banners/clocks.jpg";
import gifting from "../../assets/images/banners/gifting-watches.jpg";
import promo from "../../assets/images/banners/velora-watches-promo.jpg";
import aura from "../../assets/images/banners/aura-cocktails.jpg";

const tiles = [
  { img: clocks, alt: "Velora Clocks", to: "/PremiumWatches", tag: "Clocks" },
  { img: gifting, alt: "Looking for a gift?", to: "/Women", tag: "Gifting" },
  { img: promo, alt: "Velora Watches", to: "/Men", tag: "Velora Watches" },
  { img: aura, alt: "Aura by Velora — Evening Edit", to: "/Women", tag: "Aura" },
];

export default function PromoTiles() {
  return (
    <section className="promo-section" aria-label="Featured promotions">
      <div className="promo-grid">
        {tiles.map((tile) => (
          <Link to={tile.to} key={tile.tag} className="promo-tile">
            <img src={tile.img} alt={tile.alt} loading="lazy" />
            <span className="promo-tag">{tile.tag}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
