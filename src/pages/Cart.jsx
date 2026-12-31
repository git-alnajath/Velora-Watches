import React from "react";
import Navbar from "../components/layout/Navbar";
import CategoriesMenu from "../components/layout/CategoriesMenu";
import Footer from "../components/layout/Footer";
import CartItems from "../components/cart/CartItems";

export default function Cart() {
  return (
    <>
      <Navbar />
      <CategoriesMenu />
      <CartItems />
      <Footer />
    </>
  );
}
