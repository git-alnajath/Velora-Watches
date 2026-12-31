import React from "react";
import { Link } from "react-router-dom";
import "./Hero.css";
import heroPic from "../../assets/images/banners/hero-portrait.jpg";

export default function Hero() {
  return (
    <section className="home-hero">
      <div className="home-hero-inner">
        <div className="home-hero-media">
          <img src={heroPic} alt="Velora automatic watch" />
        </div>
        <div className="home-hero-copy">
          <span className="home-hero-eyebrow">Velora · Timeless by Design</span>
          <h1>Crafted for time, designed for you</h1>
          <p>
            Precision movements, considered details and a finish that speaks
            quietly. Discover the VELORA collection of analog, smart and
            premium watches.
          </p>
          <div className="home-hero-actions">
            <Link to="/Men" className="hero-btn hero-btn-primary">
              Explore for Men
            </Link>
            <Link to="/Women" className="hero-btn hero-btn-ghost">
              Explore for Women
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
