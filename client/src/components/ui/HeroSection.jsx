import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function HeroSection() {
  return (
    <section className="relative min-h-[570px] overflow-hidden bg-[#493326] text-white">
      <img
        src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1800&q=90"
        alt="Premium handcrafted wooden furniture in a refined living room"
        className="absolute inset-0 h-full w-full object-cover opacity-60"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#493326]/95 via-[#493326]/65 to-[#493326]/10" />
      <div className="relative mx-auto flex min-h-[570px] max-w-7xl items-center px-5 py-16 lg:px-6">
        <div className="max-w-2xl">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.24em] text-[#D8C3A5]">
            Handcrafted in India
          </p>
          <h1 className="text-4xl font-semibold leading-[1.08] md:text-6xl">
            Furniture made for the way you live.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-white/80 md:text-lg">
            Discover enduring solid-wood furniture, thoughtfully designed and custom-crafted
            for the character of your home.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/products"
              className="rounded-full bg-[#FAF8F3] px-6 py-3.5 text-sm font-bold text-[#493326] hover:bg-[#D8C3A5]"
            >
              Explore Collection
            </Link>
            <Link
              to="/custom-furniture"
              className="flex items-center gap-2 rounded-full border border-white/55 px-6 py-3.5 text-sm font-bold hover:bg-white/10"
            >
              Customize Your Furniture <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
