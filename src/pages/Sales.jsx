import React from "react";
import Navbar from "../components/layout/Navbar";
import CategoriesMenu from "../components/layout/CategoriesMenu";
import Footer from "../components/layout/Footer";
import ProductCard from "../components/product/ProductCard";
import PromoPair from "../components/sections/PromoPair";
import saleWatches from "../data/saleWatches";
import themes from "../themes";
import { applyProductOverrides } from "../utils/productOverrides";
import saleAutomatic from "../assets/images/banners/sale-automatic.jpg";
import saleAura from "../assets/images/banners/sale-aura.jpg";

const promos = [
  { img: saleAutomatic, alt: "Velora Automatic — Style goes deeper", to: "/AnalogWatches" },
  { img: saleAura, alt: "Aura by Velora — Evening Edit", to: "/Women" },
];

export default function Sales() {
  return (
    <>
      <Navbar />
      <CategoriesMenu />
      <PromoPair items={promos} />
      <ProductCard
        data={applyProductOverrides("sale", saleWatches).map((w, i) => ({ ...w, id: `sale-${i}` }))}
        theme={themes.sale}
      />
      <Footer />
    </>
  );
}
