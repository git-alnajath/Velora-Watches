import React, { useState, useEffect } from "react";
import { Link, NavLink } from "react-router-dom";
import "./Navbar.css";
import veloraLogo from "../../assets/images/brand/velora-logo.svg";

export default function Navbar() {
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const syncCart = () => {
      const cart = JSON.parse(localStorage.getItem("cart")) || [];
      setCartCount(cart.reduce((sum, item) => sum + (item.quantity || 0), 0));
    };
    syncCart();
    window.addEventListener("cartUpdated", syncCart);
    return () => window.removeEventListener("cartUpdated", syncCart);
  }, []);

  return (
    <header className="navbar" id="navbar">
      <div className="navbar-inner">
        <Link to="/" className="logo" aria-label="Velora home">
          <img src={veloraLogo} alt="Velora Logo" className="logo-icon" />
          <span className="logo-text">VELORA</span>
        </Link>

        <div className="search-box" role="search">
          <i className="fa fa-search search-icon" aria-hidden="true"></i>
          <input type="text" placeholder="Search watches, collections..." aria-label="Search" />
          <i className="fa fa-times close-icon" aria-hidden="true"></i>
        </div>

        <nav className="menu" aria-label="Account and shopping">
          <NavLink className="icon-link" to="/Auth">
            <i className="fa-regular fa-user" aria-hidden="true"></i>
            <span>Account</span>
          </NavLink>
          <NavLink className="icon-link" to="/Wishlist">
            <i className="fa-regular fa-heart" aria-hidden="true"></i>
            <span>Wishlist</span>
          </NavLink>
          <NavLink className="icon-link" to="/Cart">
            <i className="fa-solid fa-bag-shopping cart-icon" aria-hidden="true">
              <span className="cart-count">{cartCount}</span>
            </i>
            <span>Cart</span>
          </NavLink>
          <Link className="icon-link" to="/">
            <i className="fa-solid fa-box" aria-hidden="true"></i>
            <span>Track Order</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
