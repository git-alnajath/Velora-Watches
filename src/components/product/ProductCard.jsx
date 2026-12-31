import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./ProductCard.css";

export default function ProductCard({ data = [], theme }) {
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = () => {
      setCart(JSON.parse(localStorage.getItem("cart")) || []);
      setWishlist(JSON.parse(localStorage.getItem("wishlist")) || []);
    };
    loadData();
    window.addEventListener("cartUpdated", loadData);
    window.addEventListener("wishlistUpdated", loadData);
    return () => {
      window.removeEventListener("cartUpdated", loadData);
      window.removeEventListener("wishlistUpdated", loadData);
    };
  }, []);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => setToast(null), 1800);
  }, []);

  const handleCartClick = (watch) => {
    const exists = cart.find((item) => item.id === watch.id);
    if (exists) {
      navigate("/Cart");
      return;
    }
    const updatedCart = [...cart, { ...watch, quantity: 1 }];
    setCart(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));
    window.dispatchEvent(new Event("cartUpdated"));
    showToast("Added to cart");
  };

  const toggleWishlist = (watch) => {
    const exists = wishlist.find((item) => item.id === watch.id);
    const updated = exists
      ? wishlist.filter((item) => item.id !== watch.id)
      : [...wishlist, watch];
    setWishlist(updated);
    localStorage.setItem("wishlist", JSON.stringify(updated));
    window.dispatchEvent(new Event("wishlistUpdated"));
    if (!exists) showToast("Added to wishlist");
  };

  return (
    <section
      id="collection-grid"
      className="collection-grid"
      style={{ backgroundColor: theme?.bg || "#faf8f4" }}
    >
      <div className="collection-inner">
        {data.map((watch) => {
          const inCart = cart.find((item) => item.id === watch.id);
          const inWishlist = wishlist.find((item) => item.id === watch.id);

          return (
            <article
              key={watch.id}
              className="watch"
              style={{ backgroundColor: theme?.cardBg || "#ffffff" }}
            >
              <div className="watch-image">
                <img src={watch.image} alt={watch.description || watch.name} loading="lazy" />
                {watch.badge && (
                  <span
                    className="watch-badge"
                    style={{
                      backgroundColor: theme?.badgeBg || "#141414",
                      color: theme?.badgeColor || "#ffffff",
                    }}
                  >
                    {watch.badge}
                  </span>
                )}
              </div>

              <div className="watch-content">
                <div className="watch-heading">
                  <span className="watch-brand">{watch.brand}</span>
                  <h5 className="watch-name">{watch.name}</h5>
                </div>
                <p className="watch-desc" title={watch.description}>
                  {watch.description}
                </p>
                <h4 className="watch-price">
                  ₹{Number(watch.price).toLocaleString("en-IN")}
                </h4>

                <div className="watch-actions">
                  <button
                    type="button"
                    className={`action-btn cart-btn ${inCart ? "active" : ""}`}
                    onClick={() => handleCartClick(watch)}
                    style={{
                      backgroundColor: inCart
                        ? theme?.cartActive || "#1f7a4d"
                        : theme?.btn || "#141414",
                      color: inCart
                        ? theme?.cartActiveText || "#ffffff"
                        : theme?.btnText || "#ffffff",
                    }}
                    onMouseOver={(e) => {
                      if (!inCart) e.currentTarget.style.backgroundColor = theme?.hover || "#c9a24b";
                    }}
                    onMouseOut={(e) => {
                      if (!inCart) e.currentTarget.style.backgroundColor = theme?.btn || "#141414";
                    }}
                  >
                    {inCart ? (
                      <>
                        <i className="fas fa-check" aria-hidden="true"></i> Go to Cart
                      </>
                    ) : (
                      <>
                        <i className="fas fa-shopping-cart" aria-hidden="true"></i> Add to Cart
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className={`action-btn wishlist-btn ${inWishlist ? "active" : ""}`}
                    onClick={() => toggleWishlist(watch)}
                    style={{
                      backgroundColor: inWishlist
                        ? theme?.wishlistText || "#8a6424"
                        : theme?.wishlistBtn || "#f3f1ec",
                      color: inWishlist
                        ? "#ffffff"
                        : theme?.wishlistText || "#141414",
                    }}
                    aria-pressed={inWishlist}
                    aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                  >
                    <i
                      className={inWishlist ? "fas fa-heart" : "far fa-heart"}
                      aria-hidden="true"
                    ></i>
                    <span>{inWishlist ? "Wishlisted" : "Wishlist"}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {toast && (
        <div className="watch-toast" role="status">
          <i className="fas fa-check-circle" aria-hidden="true"></i> {toast}
        </div>
      )}
    </section>
  );
}
