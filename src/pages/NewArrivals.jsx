import React from "react";
import Navbar from "../components/layout/Navbar";
import CategoriesMenu from "../components/layout/CategoriesMenu";
import Footer from "../components/layout/Footer";
import ProductCard from "../components/product/ProductCard";
import OfferCarousel from "../components/sections/OfferCarousel";
import newArrivals from "../data/newArrivals";
import themes from "../themes";
import { applyProductOverrides } from "../utils/productOverrides";
import banner from "../assets/images/banners/velora-new-arrivals.jpg";

export default function NewArrivals() {
  return (
    <>
      <Navbar />
      <CategoriesMenu />
      <OfferCarousel image={banner} alt="Velora New Arrivals" code="NEW10" />
      <ProductCard
        data={applyProductOverrides("newArrivals", newArrivals).map((w, i) => ({ ...w, id: `new-${i}` }))}
        theme={themes.newArrivals}
      />
      <Footer />
    </>
  );
}
