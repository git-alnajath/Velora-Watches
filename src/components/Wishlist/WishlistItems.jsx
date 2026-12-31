import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Wishlist.css";

const readWishlist = () => JSON.parse(localStorage.getItem("wishlist")) || [];
const readCart = () => JSON.parse(localStorage.getItem("cart")) || [];

export default function WishlistItems() {
  const navigate = useNavigate();
  const [wishlist, setWishlist] = useState(readWishlist);

  // keep "added to cart" flag in sync with the real cart
  useEffect(() => {
    const sync = () => {
      const cart = readCart();
      setWishlist((prev) =>
        prev.map((item) => ({
          ...item,
          addedToCart: cart.some((c) => c.id === item.id),
        }))
      );
    };
    sync();
    window.addEventListener("cartUpdated", sync);
    window.addEventListener("wishlistUpdated", sync);
    return () => {
      window.removeEventListener("cartUpdated", sync);
      window.removeEventListener("wishlistUpdated", sync);
    };
  }, []);

  const persist = (updated) => {
    setWishlist(updated);
    localStorage.setItem("wishlist", JSON.stringify(updated));
    window.dispatchEvent(new Event("wishlistUpdated"));
  };

  const handleAddToCart = (product) => {
    const cart = readCart();
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ ...product, quantity: 1 });
    }
    localStorage.setItem("cart", JSON.stringify(cart));
    window.dispatchEvent(new Event("cartUpdated"));
  };

  const handleRemove = (id) => {
    persist(wishlist.filter((item) => item.id !== id));
  };

  return (
    <main className="wishlist-page">
      <div className="container">
        <div className="wishlist-header">
          <div>
            <span className="wishlist-eyebrow">Velora</span>
            <h1 className="wishlist-title">My Wishlist</h1>
          </div>
          <span className="wishlist-count">
            {wishlist.length} {wishlist.length === 1 ? "item" : "items"}
          </span>
        </div>

        {wishlist.length === 0 ? (
          <div className="empty-wishlist">
            <i className="far fa-heart" aria-hidden="true"></i>
            <p>Your wishlist is empty</p>
            <button type="button" className="continue-btn" onClick={() => navigate("/")}>
              Continue Shopping
            </button>
          </div>
        ) : (
          <div className="wishlist-grid">
            {wishlist.map((item) => (
              <article key={item.id} className="wish-card">
                <div className="wish-image">
                  <img src={item.image} alt={item.description || item.name} />
                  {item.badge && <span className="wish-badge">{item.badge}</span>}
                </div>
                <div className="wish-content">
                  <div className="wish-heading">
                    <span className="wish-brand">{item.brand}</span>
                    <h5 className="wish-name">{item.name}</h5>
                  </div>
                  <p className="wish-desc">{item.description}</p>
                  <h4 className="wish-price">
                    ₹{Number(item.price).toLocaleString("en-IN")}
                  </h4>
                  <div className="wish-actions">
                    {item.addedToCart ? (
                      <button
                        type="button"
                        className="wish-cart-btn in-cart"
                        onClick={() => navigate("/Cart")}
                      >
                        <i className="fas fa-check" aria-hidden="true"></i> Go to Cart
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="wish-cart-btn"
                        onClick={() => handleAddToCart(item)}
                      >
                        <i className="fas fa-shopping-cart" aria-hidden="true"></i> Add to Cart
                      </button>
                    )}
                    <button
                      type="button"
                      className="wish-remove-btn"
                      onClick={() => handleRemove(item.id)}
                      aria-label="Remove from wishlist"
                    >
                      <i className="fas fa-trash" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
