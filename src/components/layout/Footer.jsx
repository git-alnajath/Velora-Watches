import React from "react";
import { Link } from "react-router-dom";
import "./Footer.css";
import {
  FaApple,
  FaGooglePlay,
  FaFacebook,
  FaInstagram,
  FaTwitter,
  FaWhatsapp,
  FaChevronDown,
} from "react-icons/fa";

const sections = [
  {
    id: "collections",
    title: "Collections",
    links: [
      { label: "Men's Watches", to: "/Men" },
      { label: "Women's Watches", to: "/Women" },
      { label: "Smart Watches", to: "/SmartWatches" },
      { label: "Premium Watches", to: "/PremiumWatches" },
    ],
  },
  {
    id: "customer-service",
    title: "Customer Service",
    links: [
      { label: "Track Order", to: "/" },
      { label: "Bestsellers", to: "/Bestsellars" },
      { label: "New Arrivals", to: "/NewArrivals" },
      { label: "Sale", to: "/Sales" },
    ],
  },
  {
    id: "contact",
    title: "Contact Us",
    links: [
      { label: "+91 8056-353-551", href: "tel:8056353551" },
      { label: "alnajath1@gmail.com", href: "mailto:alnajath1@gmail.com" },
      { label: "Help & Contact", to: "/" },
      { label: "FAQs", to: "/" },
    ],
  },
  {
    id: "about",
    title: "About Velora",
    links: [
      { label: "Brand Protection", to: "/" },
      { label: "Corporate", to: "/" },
      { label: "Careers", to: "/" },
      { label: "Blog", to: "/" },
    ],
  },
];

const socials = [
  { icon: <FaFacebook />, label: "Facebook" },
  { icon: <FaInstagram />, label: "Instagram" },
  { icon: <FaTwitter />, label: "Twitter" },
  { icon: <FaWhatsapp />, label: "WhatsApp" },
];

const Footer = () => {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-columns">
          {sections.map((section) => (
            <div className="footer-section" key={section.id}>
              <input
                type="checkbox"
                id={`footer-toggle-${section.id}`}
                className="dropdown-toggle"
              />
              <label htmlFor={`footer-toggle-${section.id}`} className="footer-header">
                <h3 className="footer-title">{section.title}</h3>
                <FaChevronDown className="dropdown-icon" aria-hidden="true" />
              </label>
              <ul className="footer-links">
                {section.links.map((link) => (
                  <li key={link.label}>
                    {link.to ? (
                      <Link to={link.to}>{link.label}</Link>
                    ) : (
                      <a href={link.href}>{link.label}</a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="footer-section app-download">
            <h3 className="footer-title">Download the Velora App</h3>
            <div className="app-buttons">
              <a href="#top" className="app-btn" aria-label="Download on the App Store">
                <FaApple aria-hidden="true" />
                <span>
                  <small>Download on the</small>
                  <strong>App Store</strong>
                </span>
              </a>
              <a href="#top" className="app-btn" aria-label="Get it on Google Play">
                <FaGooglePlay aria-hidden="true" />
                <span>
                  <small>GET IT ON</small>
                  <strong>Google Play</strong>
                </span>
              </a>
            </div>

            <div className="social-section">
              <span className="footer-subtitle">Follow Us</span>
              <div className="social-icons">
                {socials.map((social) => (
                  <a href="#top" key={social.label} aria-label={social.label}>
                    {social.icon}
                  </a>
                ))}
              </div>
            </div>

            <div className="help-section">
              <p className="whatsapp-text">
                <span>Want Help? Chat with us on</span>
                <a href="#top" aria-label="Chat on WhatsApp">
                  <FaWhatsapp aria-hidden="true" />
                </a>
              </p>
              <p className="timing">
                Operating Hours: 10:00 AM – 10:00 PM
                <br />
                Monday to Sunday
              </p>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="payment-methods" aria-label="Accepted payment methods">
            <span className="pay-chip">VISA</span>
            <span className="pay-chip">Mastercard</span>
            <span className="pay-chip">PayPal</span>
            <span className="pay-chip">UPI</span>
          </div>

          <p className="copyright">© 2025 Velora. All Rights Reserved.</p>

          <div className="legal-links">
            <Link to="/">Terms &amp; Conditions</Link>
            <Link to="/">Privacy Policy</Link>
            <Link to="/">Warranty Policy</Link>
            <Link to="/admin">Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
