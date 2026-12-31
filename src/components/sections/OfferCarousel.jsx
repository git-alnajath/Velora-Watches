import React, { useState, useEffect, useCallback } from "react";
import "./OfferCarousel.css";

/**
 * Two-slide promo carousel:
 *   slide 1 — the category banner strip
 *   slide 2 — a black offer panel with a promo code
 */
export default function OfferCarousel({ image, alt = "Velora banner", code = "NEW10" }) {
  const [current, setCurrent] = useState(0);
  const total = 2;

  const next = useCallback(() => setCurrent((c) => (c + 1) % total), []);
  const prev = () => setCurrent((c) => (c === 0 ? total - 1 : c - 1));

  useEffect(() => {
    const timer = setInterval(next, 4500);
    return () => clearInterval(timer);
  }, [next]);

  return (
    <section className="offer-carousel" aria-label="Offers">
      <div
        className="offer-track"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        <div className="offer-slide">
          <img src={image} alt={alt} />
        </div>

        <div className="offer-slide offer-slide-panel">
          <div className="offer-code">
            <span className="offer-code-label">USE CODE</span>
            <span className="offer-code-value">{code}</span>
          </div>
          <div className="offer-message">
            <p className="offer-title">
              Get <span>10% OFF*</span> on your first order
            </p>
            <p className="offer-note">On new watches over ₹12,499</p>
          </div>
        </div>
      </div>

      <button type="button" className="offer-btn offer-prev" onClick={prev} aria-label="Previous offer">
        <i className="fa-solid fa-chevron-left" aria-hidden="true"></i>
      </button>
      <button type="button" className="offer-btn offer-next" onClick={next} aria-label="Next offer">
        <i className="fa-solid fa-chevron-right" aria-hidden="true"></i>
      </button>

      <div className="offer-dots">
        {[0, 1].map((i) => (
          <button
            type="button"
            key={i}
            aria-label={`Go to offer ${i + 1}`}
            className={`offer-dot ${current === i ? "active" : ""}`}
            onClick={() => setCurrent(i)}
          ></button>
        ))}
      </div>
    </section>
  );
}
