import React from "react";
import Navbar from "../components/layout/Navbar";
import CategoriesMenu from "../components/layout/CategoriesMenu";
import Footer from "../components/layout/Footer";
import ProductCard from "../components/product/ProductCard";
import OfferCarousel from "../components/sections/OfferCarousel";
import premiumWatches from "../data/premiumWatches";
import themes from "../themes";
import { applyProductOverrides } from "../utils/productOverrides";
import banner from "../assets/images/banners/premium.jpg";

export default function PremiumWatches() {
  return (
    <>
      <Navbar />
      <CategoriesMenu />
      <OfferCarousel image={banner} alt="Velora Premium Sale" code="HELLO10" />
      <ProductCard
        data={applyProductOverrides("premium", premiumWatches).map((w, i) => ({ ...w, id: `premium-${i}` }))}
        theme={themes.premiumWatches}
      />
      <Footer />
    </>
  );
}
