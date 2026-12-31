import React, { useState, useEffect, useCallback } from "react";
import "./ImageCarousel.css";

/** Full-width strip carousel for wide banner images. */
export default function ImageCarousel({ images = [], label = "Promotions" }) {
  const [current, setCurrent] = useState(0);
  const total = images.length;

  const next = useCallback(() => {
    if (total > 1) setCurrent((c) => (c + 1) % total);
  }, [total]);

  const prev = () => setCurrent((c) => (c === 0 ? total - 1 : c - 1));

  useEffect(() => {
    if (total < 2) return undefined;
    const timer = setInterval(next, 4500);
    return () => clearInterval(timer);
  }, [next, total]);

  if (total === 0) return null;

  return (
    <section className="image-carousel" aria-label={label}>
      <div
        className="image-carousel-track"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {images.map((img, i) => (
          <div className="image-carousel-slide" key={i}>
            <img src={img.src} alt={img.alt || `${label} ${i + 1}`} />
          </div>
        ))}
      </div>

      {total > 1 && (
        <>
          <button
            type="button"
            className="image-carousel-btn prev"
            onClick={prev}
            aria-label="Previous slide"
          >
            <i className="fa-solid fa-chevron-left" aria-hidden="true"></i>
          </button>
          <button
            type="button"
            className="image-carousel-btn next"
            onClick={next}
            aria-label="Next slide"
          >
            <i className="fa-solid fa-chevron-right" aria-hidden="true"></i>
          </button>
          <div className="image-carousel-dots">
            {images.map((_, i) => (
              <button
                type="button"
                key={i}
                aria-label={`Go to slide ${i + 1}`}
                className={`image-carousel-dot ${current === i ? "active" : ""}`}
                onClick={() => setCurrent(i)}
              ></button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
