import React from "react";
import Navbar from "../components/layout/Navbar";
import CategoriesMenu from "../components/layout/CategoriesMenu";
import Footer from "../components/layout/Footer";
import ProductCard from "../components/product/ProductCard";
import OfferCarousel from "../components/sections/OfferCarousel";
import bsWatches from "../data/menWatches";
import themes from "../themes";
import { applyProductOverrides } from "../utils/productOverrides";
import banner from "../assets/images/banners/velora-bestsellers.jpg";

export default function Bestsellars() {
  return (
    <>
      <Navbar />
      <CategoriesMenu />
      <OfferCarousel image={banner} alt="Velora Bestsellers" code="NEW10" />
      <ProductCard
        data={applyProductOverrides("men", bsWatches).map((w, i) => ({ ...w, id: `Bs-${i}` }))}
        theme={themes.bestsellars}
      />
      <Footer />
    </>
  );
}
