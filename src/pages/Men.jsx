import React from "react";
import Navbar from "../components/layout/Navbar";
import CategoriesMenu from "../components/layout/CategoriesMenu";
import Footer from "../components/layout/Footer";
import ProductCard from "../components/product/ProductCard";
import menWatches from "../data/menWatches";
import themes from "../themes";

export default function Men() {
  return (
    <>
      <Navbar />
      <CategoriesMenu />
      <ProductCard
        data={menWatches.map((w, i) => ({ ...w, id: `men-${i}` }))}
        theme={themes.men}
      />
      <Footer />
    </>
  );
}
