import { Facebook, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="mt-20 bg-[#493326] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-2 lg:grid-cols-4 lg:px-6">
        <div>
          <Link to="/" className="text-2xl font-bold tracking-tight">
            WOOD<span className="text-[#D8C3A5]">CRAFT</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-7 text-white/65">
            Furniture shaped around your home, handcrafted in honest materials and designed to last.
          </p>
        </div>
        <div>
          <h3 className="font-semibold">Quick links</h3>
          <div className="mt-4 space-y-3 text-sm text-white/65">
            <Link className="block hover:text-white" to="/">Home</Link>
            <Link className="block hover:text-white" to="/products">Shop</Link>
            <Link className="block hover:text-white" to="/custom-furniture">Custom Furniture</Link>
            <Link className="block hover:text-white" to="/orders">My Orders</Link>
          </div>
        </div>
        <div>
          <h3 className="font-semibold">Customer support</h3>
          <div className="mt-4 space-y-3 text-sm text-white/65">
            <p className="flex items-center gap-2"><Phone size={15} /> +91 98765 43210</p>
            <p className="flex items-center gap-2"><Mail size={15} /> support@woodcraft.in</p>
            <p className="flex items-center gap-2"><MapPin size={15} /> Bengaluru, India</p>
          </div>
        </div>
        <div>
          <h3 className="font-semibold">Follow WoodCraft</h3>
          <div className="mt-4 flex gap-3">
            <a href="#instagram" className="grid h-10 w-10 place-items-center rounded-full border border-white/20 hover:bg-white hover:text-[#493326]" aria-label="Instagram"><Instagram size={18} /></a>
            <a href="#facebook" className="grid h-10 w-10 place-items-center rounded-full border border-white/20 hover:bg-white hover:text-[#493326]" aria-label="Facebook"><Facebook size={18} /></a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-white/50">
        © 2026 WoodCraft Furniture. All rights reserved.
      </div>
    </footer>
  );
}
