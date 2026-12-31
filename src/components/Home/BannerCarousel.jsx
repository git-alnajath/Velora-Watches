import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "./BannerCarousel.css";

import auraBanner from "../../assets/images/banners/aura-evening-edit.jpg";
import bestsellerBanner from "../../assets/images/banners/home-bestsellers.jpg";
import newArrivalsBanner from "../../assets/images/banners/home-new-arrivals.jpg";
import smartBanner from "../../assets/images/banners/home-smart.jpg";

const banners = [
  {
    name: "Evening Edit",
    img: auraBanner,
    alt: "Aura by Velora â€” Evening Edit",
    heading: "AURA",
    span: "by",
    brand: "VELORA",
    caption: "Evening Edit",
    buttonLabel: "Shop Now",
    buttonLink: "/Women",
    className: "banner-cocktails",
  },
  {
    name: "Bestsellers",
    img: bestsellerBanner,
    alt: "Velora Bestsellers",
    buttonLabel: "Shop Bestsellers",
    buttonLink: "/Bestsellars",
    className: "banner-strip",
  },
  {
    name: "New Arrivals",
    img: newArrivalsBanner,
    alt: "Velora New Arrivals",
    buttonLabel: "Explore New Arrivals",
    buttonLink: "/NewArrivals",
    className: "banner-strip",
  },
  {
    name: "Smart Watches",
    img: smartBanner,
    alt: "Velora Smart Watches",
    buttonLabel: "Shop Smart Watches",
    buttonLink: "/SmartWatches",
    className: "banner-strip",
  },
];

export default function BannerCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const swiperRef = useRef(null);

  useEffect(() => {
    setProgress(0);
    const step = 100 / 60;
    const interval = setInterval(() => {
      setProgress((p) => (p >= 100 ? 100 : p + step));
    }, 50);
    return () => clearInterval(interval);
  }, [activeIndex]);

  return (
    <section className="carousel-container" aria-label="Featured collections">
      <Swiper
        modules={[Autoplay, Navigation]}
        autoplay={{ delay: 5000, disableOnInteraction: false }}
        loop={true}
        navigation={true}
        speed={700}
        onSlideChange={(swiper) => setActiveIndex(swiper.realIndex)}
        onSwiper={(swiper) => (swiperRef.current = swiper)}
      >
        {banners.map((banner, i) => (
          <SwiperSlide key={banner.name}>
            <div className="banner-slide">
              <img src={banner.img} alt={banner.alt} className="banner-img" />

              {i === 0 ? (
                <div className={`banner-info ${banner.className}`}>
                  <div className="details">
                    <h1 className="banner-heading">{banner.heading}</h1>
                    <p className="banner-subtext">
                      {banner.span && <span>{banner.span}</span>}{" "}
                      {banner.brand && <strong>{banner.brand}</strong>}
                    </p>
                    <p className="banner-cocktail">{banner.caption}</p>
                  </div>
                  <Link to={banner.buttonLink} className="banner-btn">
                    {banner.buttonLabel}
                  </Link>
                </div>
              ) : (
                <div className={`banner-info ${banner.className}`}>
                  <Link to={banner.buttonLink} className="banner-btn">
                    {banner.buttonLabel}
                  </Link>
                </div>
              )}
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      <div className="banner-names">
        {banners.map((banner, i) => (
          <button
            type="button"
            key={banner.name}
            className={`banner-name ${i === activeIndex ? "active" : ""}`}
            onClick={() => swiperRef.current?.slideToLoop(i)}
          >
            <span>{banner.name}</span>
            {i === activeIndex && (
              <span
                className="progress-bar"
                style={{ width: `${Math.min(progress, 100)}%` }}
              ></span>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
