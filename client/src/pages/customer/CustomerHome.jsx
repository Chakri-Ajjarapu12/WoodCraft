import { Hammer, Ruler, ShieldCheck, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import HeroSection from "../../components/ui/HeroSection";
import SectionHeading from "../../components/common/SectionHeading";
import CategoryCard from "../../components/ui/CategoryCard";
import FeaturedProductCard from "../../components/ui/FeaturedProductCard";
import TestimonialCard from "../../components/ui/TestimonialCard";

const categories = [
  { name: "Beds", image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=85" },
  { name: "Sofas", image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=85" },
  { name: "Dining Tables", image: "https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=800&q=85" },
  { name: "Chairs", image: "https://images.unsplash.com/photo-1598300056393-4aac492f4344?auto=format&fit=crop&w=800&q=85" },
  { name: "Wardrobes", image: "https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=800&q=85" },
  { name: "TV Units", image: "https://images.unsplash.com/photo-1615529182904-14819c35db37?auto=format&fit=crop&w=800&q=85" },
  { name: "Doors", image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=85" },
  { name: "Office Furniture", image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=800&q=85" },
];

const featuredProducts = [
  {
    id: "1",
    name: "The Solid Oak Queen Bed",
    category: "Beds",
    price: 48900,
    description: "A quiet, grounded bed crafted in solid oak with a softly rounded headboard.",
    image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "2",
    name: "Walnut Three-Seater Sofa",
    category: "Sofas",
    price: 62500,
    description: "Deep comfort framed by elegant walnut joinery and tailored upholstery.",
    image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "3",
    name: "Aranya Dining Table",
    category: "Dining Tables",
    price: 38900,
    description: "A generous six-seat dining table celebrating natural grain and skilled joinery.",
    image: "https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "6",
    name: "Founder Executive Desk",
    category: "Office Furniture",
    price: 32500,
    description: "A spacious working desk designed around focus and beautiful wood grain.",
    image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=85",
  },
];

const testimonials = [
  { name: "Meera Kapoor", location: "Bengaluru", quote: "The dining table feels substantial and personal. It has become the center of our home." },
  { name: "Rohan Shah", location: "Pune", quote: "WoodCraft understood our space and helped us get every measurement right." },
  { name: "Ananya Reddy", location: "Hyderabad", quote: "Beautiful finish, thoughtful delivery and a wardrobe that fits perfectly." },
];

export default function CustomerHome() {
  return (
    <>
      <HeroSection />

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-6">
        <div className="flex items-end justify-between gap-6">
          <SectionHeading eyebrow="Explore the collection" title="Furniture for every room" />
          <Link to="/products" className="hidden text-sm font-bold text-[#493326] hover:text-[#B58A50] sm:block">
            View all categories
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {categories.map((category) => (
            <CategoryCard key={category.name} category={category} />
          ))}
        </div>
      </section>

      <section className="border-y border-[#E7DFCf] bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16 lg:px-6">
          <SectionHeading
            eyebrow="Why WoodCraft"
            title="Made with patience, built for years"
            description="Every piece balances enduring materials, considered proportions and attentive local craftsmanship."
            align="center"
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: ShieldCheck, title: "Premium Quality Wood", text: "Responsibly selected solid woods chosen for character and durability." },
              { icon: Ruler, title: "Custom Measurements", text: "Dimensions adapted to the proportions of your room." },
              { icon: Hammer, title: "Skilled Craftsmanship", text: "Careful joinery and finishing by experienced craftspeople." },
              { icon: Truck, title: "Safe Delivery", text: "Protected packing, careful handling and supported assembly." },
            ].map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-2xl bg-[#FAF8F3] p-6">
                <div className="grid h-11 w-11 place-items-center rounded-full bg-[#493326] text-white">
                  <Icon size={20} />
                </div>
                <h3 className="mt-5 font-semibold text-[#493326]">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#81796F]">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-6">
        <div className="flex items-end justify-between gap-6">
          <SectionHeading eyebrow="Featured furniture" title="Pieces to live with" />
          <Link to="/products" className="hidden text-sm font-bold text-[#493326] hover:text-[#B58A50] sm:block">
            View collection
          </Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product) => (
            <FeaturedProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-8 lg:px-6">
        <div className="grid overflow-hidden rounded-[28px] bg-[#EAE0CF] lg:grid-cols-[1fr_.9fr]">
          <div className="p-8 md:p-14">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B58A50]">Made for your space</p>
            <h2 className="mt-3 max-w-xl text-3xl font-semibold text-[#493326] md:text-4xl">
              Not quite the right size? Make it yours.
            </h2>
            <p className="mt-5 max-w-xl leading-7 text-[#81796F]">
              Customize dimensions, wood, color and finish to create furniture that belongs naturally in your home.
            </p>
            <Link
              to="/custom-furniture"
              className="mt-8 inline-flex rounded-full bg-[#493326] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#38261c]"
            >
              Customize Now
            </Link>
          </div>
          <img
            src="https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?auto=format&fit=crop&w=1200&q=85"
            alt="Custom wooden furniture in a modern interior"
            className="h-72 w-full object-cover lg:h-full"
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-6">
        <SectionHeading
          eyebrow="Customer stories"
          title="Homes shaped by WoodCraft"
          description="Sample experiences shared by customers of a handcrafted furniture journey."
          align="center"
        />
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {testimonials.map((testimonial) => (
            <TestimonialCard key={testimonial.name} testimonial={testimonial} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-4 lg:px-6">
        <div className="rounded-[28px] bg-[#493326] px-6 py-12 text-center text-white md:px-12">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D8C3A5]">Begin your piece</p>
          <h2 className="mx-auto mt-3 max-w-xl text-3xl font-semibold">Furniture should feel unmistakably yours.</h2>
          <Link
            to="/custom-furniture"
            className="mt-7 inline-flex rounded-full bg-[#FAF8F3] px-6 py-3.5 text-sm font-bold text-[#493326] hover:bg-[#D8C3A5]"
          >
            Start Customizing
          </Link>
        </div>
      </section>
    </>
  );
}
