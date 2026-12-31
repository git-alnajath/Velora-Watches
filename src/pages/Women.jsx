import React from "react";
import Navbar from "../components/layout/Navbar";
import CategoriesMenu from "../components/layout/CategoriesMenu";
import Footer from "../components/layout/Footer";
import ProductCard from "../components/product/ProductCard";
import PageHero from "../components/sections/PageHero";
import womenWatches from "../data/womenWatches";
import themes from "../themes";
import { applyProductOverrides } from "../utils/productOverrides";
import heroWomen from "../assets/images/banners/hero-women.jpg";

export default function Women() {
  return (
    <>
      <Navbar />
      <CategoriesMenu />
      <PageHero
        eyebrow="Velora Women"
        title="Elegance for every wrist"
        description="Discover our collection of women's watches — refined dials, jewellery-inspired bracelets and finishes made to be noticed."
        background={heroWomen}
      />
      <ProductCard
        data={applyProductOverrides("women", womenWatches).map((w, i) => ({ ...w, id: `women-${i}` }))}
        theme={themes.women}
      />
      <Footer />
    </>
  );
}
