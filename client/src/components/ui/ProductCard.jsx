import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import PriceDisplay from "../common/PriceDisplay";
import RatingStars from "../common/RatingStars";
import SafeImage from "../common/SafeImage";

export default function ProductCard({ product, onWishlist, wished = false }) {
  return (
    <article className="group overflow-hidden rounded-xl bg-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(73,51,38,.12)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#ECE5D8]">
        <Link to={`/products/${product.id}`}><SafeImage src={product.image} alt={product.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]" /></Link>
        {product.badge && <span className="absolute left-3 top-3 rounded-full bg-[#493326] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">{product.badge}</span>}
        <button type="button" onClick={() => onWishlist?.(product)} className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full shadow-sm transition ${wished ? "bg-[#493326] text-white" : "bg-white/95 text-[#493326] hover:bg-[#493326] hover:text-white"}`} aria-label={`${wished ? "Remove" : "Add"} ${product.name} ${wished ? "from" : "to"} wishlist`} aria-pressed={wished}><Heart size={17} fill={wished ? "currentColor" : "none"}/></button>
      </div>
      <div className="p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#B58A50]">{product.category} · {product.wood}</p>
        <Link to={`/products/${product.id}`}><h3 className="mt-2 font-semibold leading-snug text-[#292521]">{product.name}</h3></Link>
        <div className="mt-3 flex items-end justify-between gap-2">
          <div><PriceDisplay value={product.price} className="text-lg font-bold text-[#493326]" />{product.oldPrice && <p className="text-xs text-[#81796F] line-through"><PriceDisplay value={product.oldPrice}/></p>}</div>
          <RatingStars rating={product.rating} reviews={product.reviews}/>
        </div>
      </div>
    </article>
  );
}
