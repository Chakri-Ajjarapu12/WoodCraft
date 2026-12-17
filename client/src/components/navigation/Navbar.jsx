import { useState } from "react";
import { Heart, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { count, wishlistCount } = useCart();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      // The session cookie remains the source of truth; no local token is retained.
      navigate("/login", { replace: true });
    }
  };

  const links = [
    { label: "Home", to: "/" },
    { label: "Shop", to: "/products" },
    { label: "Custom Furniture", to: "/custom-furniture" },
    { label: "My Orders", to: "/orders" },
    { label: "About Us", to: "/about" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7DFCf] bg-[#FAF8F3]/95 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-7xl items-center gap-5 px-5 lg:px-6">
        <button
          type="button"
          className="grid h-10 w-10 place-items-center lg:hidden"
          onClick={() => setOpen((current) => !current)}
          aria-label="Toggle navigation"
          aria-expanded={open}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>

        <Link to="/" className="shrink-0 text-xl font-bold tracking-tight text-[#493326] md:text-2xl">
          WOOD<span className="text-[#B58A50]">CRAFT</span>
        </Link>

        <nav className="ml-auto hidden items-center gap-7 xl:flex" aria-label="Main navigation">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="text-sm font-semibold text-[#493326] hover:text-[#B58A50]">
              {link.label}
            </Link>
          ))}
        </nav>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            navigate(query.trim() ? `/products?search=${encodeURIComponent(query.trim())}` : "/products");
          }}
          className="ml-auto hidden w-full max-w-[220px] items-center rounded-full border border-[#DED5C7] bg-white px-3 py-2 xl:flex"
        >
          <Search size={16} className="shrink-0 text-[#81796F]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full px-2 text-sm outline-none"
            placeholder="Search"
            aria-label="Search furniture"
          />
        </form>

        <div className="ml-auto flex items-center gap-3 xl:ml-0">
          <Link to="/wishlist" className="relative hidden text-[#81796F] hover:text-[#493326] sm:block" aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} saved` : ""}`}>
            <Heart size={20} />
            {wishlistCount > 0 && <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-[#B58A50] px-1 text-[10px] font-bold text-white">{wishlistCount}</span>}
          </Link>
          <Link to="/cart" className="relative hidden text-[#81796F] hover:text-[#493326] sm:block" aria-label={`Shopping cart${count ? `, ${count} items` : ""}`}>
            <ShoppingBag size={21} />
            {count > 0 && <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-[#B58A50] px-1 text-[10px] font-bold text-white">{count}</span>}
          </Link>
          {user ? (
            <>
              <Link to="/profile" className="hidden items-center gap-2 text-sm font-semibold text-[#493326] sm:flex" aria-label="User profile"><span className="grid h-9 w-9 place-items-center rounded-full bg-[#493326] text-xs text-white">{String(user.name).split(" ").map((part) => part[0]).join("").slice(0,2).toUpperCase()}</span><span className="hidden xl:inline">{user.name}</span></Link>
              <button type="button" onClick={handleLogout} className="grid h-9 w-9 place-items-center rounded-full border border-[#DED5C7] text-[#493326] hover:bg-[#493326] hover:text-white" aria-label="Log out"><LogOut size={17}/></button>
            </>
          ) : (
            <Link to="/login" className="flex items-center gap-2 rounded-full border border-[#493326] px-4 py-2 text-sm font-bold text-[#493326] hover:bg-[#493326] hover:text-white"><UserRound size={16}/>Login</Link>
          )}
        </div>
      </div>

      {open && (
        <nav className="border-t border-[#E7DFCf] bg-[#FAF8F3] px-5 py-4 lg:hidden" aria-label="Mobile navigation">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-semibold text-[#493326] hover:bg-[#F2EAD9]"
              >
                {link.label}
              </Link>
            ))}
            <Link to="/wishlist" onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-sm font-semibold text-[#493326] hover:bg-[#F2EAD9]">
              Wishlist {wishlistCount > 0 && <span className="text-[#B58A50]">({wishlistCount})</span>}
            </Link>
            <Link to="/cart" onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-sm font-semibold text-[#493326] hover:bg-[#F2EAD9]">
              Shopping Cart {count > 0 && <span className="text-[#B58A50]">({count})</span>}
            </Link>
            {user ? (
              <>
                <Link to="/profile" onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-sm font-semibold text-[#493326] hover:bg-[#F2EAD9]">Profile · {user.name}</Link>
                <button type="button" onClick={() => { setOpen(false); handleLogout(); }} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#493326] hover:bg-[#F2EAD9]">Log out</button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-sm font-semibold text-[#493326] hover:bg-[#F2EAD9]">Login</Link>
                <Link to="/register" onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-sm font-semibold text-[#493326] hover:bg-[#F2EAD9]">Register</Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
