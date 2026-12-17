import { useState } from "react";
import { ArrowRight, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import PriceDisplay from "../../components/common/PriceDisplay";
import SafeImage from "../../components/common/SafeImage";

export default function Wishlist() {
  const { wishlist, loading, error, toggleWishlist, moveWishlistToCart, refresh } = useCart();
  const [notice, setNotice] = useState("");
  const [busyProduct, setBusyProduct] = useState("");

  const moveToCart = async (productId) => {
    setBusyProduct(productId);
    setNotice("");
    try {
      await moveWishlistToCart(productId);
      setNotice("Product moved to your cart.");
    } catch {
      setNotice("");
    } finally {
      setBusyProduct("");
    }
  };

  const remove = async (product) => {
    setBusyProduct(product.id);
    setNotice("");
    try {
      await toggleWishlist(product);
      setNotice("Product removed from your wishlist.");
    } catch {
      setNotice("");
    } finally {
      setBusyProduct("");
    }
  };

  if (loading) return <LoadingState label="Loading your wishlist..." />;
  if (error && !wishlist.length) {
    return <div className="mx-auto max-w-7xl px-5 py-16"><EmptyState title="Wishlist could not be loaded" description={error} action={<button type="button" onClick={refresh} className="mt-5 rounded-full bg-[#493326] px-5 py-2.5 text-sm font-bold text-white">Try again</button>} /></div>;
  }
  if (!wishlist.length) return <div className="mx-auto max-w-7xl px-5 py-16"><EmptyState title="Your wishlist is waiting" description="Save pieces you love and find them here whenever you return." action={<Link to="/products" className="mt-6 inline-block rounded-full bg-[#493326] px-6 py-3 text-sm font-bold text-white">Explore furniture</Link>} /></div>;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-6">
      <div className="flex items-center gap-3"><Heart className="text-[#B58A50]" /><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B58A50]">Saved for later</p><h1 className="mt-1 text-4xl font-semibold text-[#493326]">Your wishlist</h1></div></div>
      <p className="mt-3 text-sm text-[#81796F]">{wishlist.length} {wishlist.length === 1 ? "piece" : "pieces"} saved to your account.</p>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-4 rounded-lg bg-[#F2EAD9] px-4 py-3 text-sm text-[#493326]">{notice}</p>}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {wishlist.map(({ id, product }) => (
          <article key={id} className="overflow-hidden rounded-xl border border-[#E7DFCf] bg-white">
            <Link to={`/products/${product.id}`} className="block"><SafeImage src={product.image} alt={product.name} className="aspect-[4/3] w-full object-cover" /></Link>
            <div className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B58A50]">{product.category}</p>
              <Link to={`/products/${product.id}`}><h2 className="mt-2 font-semibold text-[#493326]">{product.name}</h2></Link>
              <div className="mt-3 flex items-center justify-between"><PriceDisplay value={product.price} className="text-lg font-bold text-[#493326]" /><span className="text-xs text-[#81796F]">{product.stock > 0 ? "In stock" : "Currently unavailable"}</span></div>
              <div className="mt-4 flex gap-2">
                <button type="button" disabled={busyProduct === product.id || product.stock < 1 || !product.isActive} onClick={() => moveToCart(product.id)} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#493326] px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"><ShoppingBag size={16} />Move to cart</button>
                <button type="button" disabled={busyProduct === product.id} onClick={() => remove(product)} className="grid h-10 w-10 place-items-center rounded-full border border-[#DED5C7] text-[#493326] hover:bg-[#F2EAD9] disabled:opacity-50" aria-label={`Remove ${product.name} from wishlist`}><Trash2 size={16} /></button>
              </div>
              <Link to={`/products/${product.id}`} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#81796F] hover:text-[#493326]">View details <ArrowRight size={13} /></Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
