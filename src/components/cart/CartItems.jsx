import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./Cart.css";
import { addOrder } from "../../utils/orders";

const readCart = () => JSON.parse(localStorage.getItem("cart")) || [];

export default function CartItems() {
  const [cart, setCart] = useState(readCart);

  useEffect(() => {
    const loadCart = () => setCart(readCart());
    window.addEventListener("cartUpdated", loadCart);
    window.addEventListener("storage", loadCart);
    return () => {
      window.removeEventListener("cartUpdated", loadCart);
      window.removeEventListener("storage", loadCart);
    };
  }, []);

  const persist = (updatedCart) => {
    setCart(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));
    window.dispatchEvent(new Event("cartUpdated"));
  };

  const updateQuantity = (id, change) => {
    const updated = cart
      .map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(1, item.quantity + change) }
          : item
      )
      .filter((item) => item.quantity > 0);
    persist(updated);
  };

  const removeFromCart = (id) => {
    persist(cart.filter((item) => item.id !== id));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * 0.06;
  const total = subtotal + tax;
  const fmt = (value) => `₹${Math.round(value).toLocaleString("en-IN")}`;

  const handleCheckout = () => {
    if (cart.length === 0) {
      window.alert("Your cart is empty!");
      return;
    }
    addOrder({
      customer: localStorage.getItem("loggedInUser") || "Guest",
      payment: "Cash on Delivery",
      address: "Address to be confirmed by phone",
      items: cart.map((item) => ({
        name: item.description || item.name,
        qty: item.quantity,
        price: Number(item.price) || 0,
      })),
      total,
    });
    window.alert(`Thank you! Order placed. Total: ${fmt(total)}`);
    persist([]);
  };

  return (
    <main className="cart-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/Men">Products</Link>
          <span>/</span>
          <span className="current">Your Cart</span>
        </nav>

        <h1 className="page-title">Your Shopping Cart</h1>

        <div className="cart-layout">
          <div className="cart-items">
            {cart.length === 0 ? (
              <div className="empty-cart">
                <i className="fas fa-shopping-cart" aria-hidden="true"></i>
                <h3>Your cart is empty</h3>
                <p>Explore the collection and add a watch you love.</p>
                <Link to="/" className="shop-now-btn">
                  Shop Now
                </Link>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.id} className="cart-item">
                  <div className="cart-item-image">
                    <img src={item.image} alt={item.name} />
                  </div>
                  <div className="cart-item-details">
                    <span className="cart-item-brand">{item.brand}</span>
                    <h3 className="cart-item-title">{item.name}</h3>
                    <p className="cart-item-desc">{item.description}</p>
                    <div className="cart-item-price">
                      {fmt(item.price * item.quantity)}
                    </div>
                    <div className="cart-item-actions">
                      <div className="quantity-controls">
                        <button
                          type="button"
                          className="quantity-btn"
                          onClick={() => updateQuantity(item.id, -1)}
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>
                        <span className="quantity-value">{item.quantity}</span>
                        <button
                          type="button"
                          className="quantity-btn"
                          onClick={() => updateQuantity(item.id, 1)}
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="remove-btn"
                        onClick={() => removeFromCart(item.id)}
                      >
                        <i className="fas fa-trash" aria-hidden="true"></i> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <aside className="cart-summary">
            <h2 className="summary-title">Order Summary</h2>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{fmt(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span className="free">FREE</span>
            </div>
            <div className="summary-row">
              <span>Tax (6%)</span>
              <span>{fmt(tax)}</span>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <span>{fmt(total)}</span>
            </div>
            <button type="button" className="checkout-btn" onClick={handleCheckout}>
              Proceed to Checkout
            </button>
            <Link to="/" className="continue-shopping">
              Continue Shopping
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
