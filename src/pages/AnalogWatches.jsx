import React from "react";
import Navbar from "../components/layout/Navbar";
import CategoriesMenu from "../components/layout/CategoriesMenu";
import Footer from "../components/layout/Footer";
import ProductCard from "../components/product/ProductCard";
import analogWatches from "../data/analogWatches";
import themes from "../themes";
import { applyProductOverrides } from "../utils/productOverrides";

export default function AnalogWatches() {
  return (
    <>
      <Navbar />
      <CategoriesMenu />
      <ProductCard
        data={applyProductOverrides("analog", analogWatches).map((w, i) => ({ ...w, id: `analog-${i}` }))}
        theme={themes.analogWatches}
      />
      <Footer />
    </>
  );
}
