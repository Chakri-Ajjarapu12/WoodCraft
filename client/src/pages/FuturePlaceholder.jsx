import { Link, useLocation } from "react-router-dom";

export default function FuturePlaceholder() {
  const labels = {
    "/shop": "Shop",
    "/custom-furniture": "Custom Furniture",
    "/orders": "My Orders",
    "/about": "About Us",
    "/wishlist": "Wishlist",
    "/cart": "Shopping Cart",
  };
  const title = labels[useLocation().pathname] || "Future feature";
  const isWishlist = useLocation().pathname === "/wishlist";
  const description = isWishlist
    ? "Wishlist persistence is not implemented in the backend. This page is not connected to a real customer account."
    : "This WoodCraft feature is clearly marked as a future implementation. No demonstration transaction or database action is being performed.";

  return (
    <main className="mx-auto max-w-3xl px-5 py-20 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B58A50]">Coming in a later phase</p>
      <h1 className="mt-3 text-4xl font-semibold text-[#493326]">{title}</h1>
      <p className="mx-auto mt-4 max-w-xl leading-7 text-[#81796F]">
        {description}
      </p>
      <Link to="/" className="mt-8 inline-flex rounded-full bg-[#493326] px-6 py-3.5 text-sm font-bold text-white">
        Return to home
      </Link>
    </main>
  );
}
