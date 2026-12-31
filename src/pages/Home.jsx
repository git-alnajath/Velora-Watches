import React from "react";
import Navbar from "../components/layout/Navbar";
import CategoriesMenu from "../components/layout/CategoriesMenu";
import Footer from "../components/layout/Footer";
import BannerCarousel from "../components/home/BannerCarousel";
import Hero from "../components/home/Hero";
import PromoTiles from "../components/home/PromoTiles";

export default function Home() {
  return (
    <>
      <Navbar />
      <CategoriesMenu />
      <BannerCarousel />
      <Hero />
      <PromoTiles />
      <Footer />
    </>
  );
}
