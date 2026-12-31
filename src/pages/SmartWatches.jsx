import React from "react";
import Navbar from "../components/layout/Navbar";
import CategoriesMenu from "../components/layout/CategoriesMenu";
import Footer from "../components/layout/Footer";
import ProductCard from "../components/product/ProductCard";
import ImageCarousel from "../components/sections/ImageCarousel";
import smartWatches from "../data/smartWatches";
import themes from "../themes";
import { applyProductOverrides } from "../utils/productOverrides";
import smart1 from "../assets/images/banners/smart-watch-1.jpg";
import smart2 from "../assets/images/banners/smart-watch-2.jpg";

const slides = [
  { src: smart1, alt: "Velora Smart Watches" },
  { src: smart2, alt: "Velora Smart Watches — built for every day" },
];

export default function SmartWatches() {
  return (
    <>
      <Navbar />
      <CategoriesMenu />
      <ImageCarousel images={slides} label="Velora Smart Watches" />
      <ProductCard
        data={applyProductOverrides("smart", smartWatches).map((w, i) => ({ ...w, id: `smart-${i}` }))}
        theme={themes.smartWatches}
      />
      <Footer />
    </>
  );
}
