import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import PriceDisplay from "../common/PriceDisplay";
import SafeImage from "../common/SafeImage";

export default function FeaturedProductCard({ product }) {
  return (
    <article className="group overflow-hidden rounded-2xl bg-white shadow-[0_10px_35px_rgba(73,51,38,.07)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(73,51,38,.12)]">
      <div className="aspect-[4/3] overflow-hidden bg-[#ECE5D8]">
        <SafeImage
          src={product.image}
          alt={product.name}
          className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
        />
      </div>
      <div className="p-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#B58A50]">{product.category}</p>
        <h3 className="mt-2 text-lg font-semibold text-[#292521]">{product.name}</h3>
        <p className="mt-2 min-h-12 text-sm leading-6 text-[#81796F]">{product.description}</p>
        <div className="mt-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[#81796F]">Starting price</p>
            <PriceDisplay value={product.price} className="mt-1 block text-lg font-bold text-[#493326]" />
          </div>
          <Link
            to={`/products/${product.id}`}
            className="grid h-10 w-10 place-items-center rounded-full bg-[#493326] text-white hover:bg-[#B58A50]"
            aria-label={`View details for ${product.name}`}
          >
            <ArrowUpRight size={17} />
          </Link>
        </div>
        <p className="mt-3 text-[11px] text-[#81796F]">Demonstration price</p>
      </div>
    </article>
  );
}
