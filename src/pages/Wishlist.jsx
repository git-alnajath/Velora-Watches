import React from "react";
import Navbar from "../components/layout/Navbar";
import CategoriesMenu from "../components/layout/CategoriesMenu";
import Footer from "../components/layout/Footer";
import WishlistItems from "../components/wishlist/WishlistItems";

export default function Wishlist() {
  return (
    <>
      <Navbar />
      <CategoriesMenu />
      <WishlistItems />
      <Footer />
    </>
  );
}
