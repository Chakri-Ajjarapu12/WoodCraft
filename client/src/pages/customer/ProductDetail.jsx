import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Heart, Maximize2, Minus, Plus, Ruler, ShieldCheck, Truck, X } from "lucide-react";
import api from "../../services/api";
import { products as demoProducts } from "../../data/demoData";
import PriceDisplay from "../../components/common/PriceDisplay";
import RatingStars from "../../components/common/RatingStars";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import FeaturedProductCard from "../../components/ui/FeaturedProductCard";
import SafeImage from "../../components/common/SafeImage";
import { useCart } from "../../context/CartContext";

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { wishlist, addItem, toggleWishlist } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [cartMessage, setCartMessage] = useState("");
  const [cartError, setCartError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      setLoading(true);
      setError("");
      setCartMessage("");
      try {
        const response = await api.get(`/products/${id}`);
        if (!active) return;
        setProduct(response.data.data);
      } catch (requestError) {
        if (!active) return;
        const demo = demoProducts.find((item) => item.id === id);
        if (demo) {
          setProduct({
            ...demo,
            basePrice: demo.price,
            thumbnail: demo.image,
            images: [
              { id: "1", imageUrl: demo.image, altText: demo.name },
              { id: "2", imageUrl: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85", altText: "Wooden furniture interior" },
              { id: "3", imageUrl: "https://images.unsplash.com/photo-1615529182904-14819c35db37?auto=format&fit=crop&w=900&q=85", altText: "Furniture detail" },
            ],
            woodTypes: [{ id: "teak", name: "Teak" }, { id: "sheesham", name: "Sheesham" }, { id: "mango", name: "Mango Wood" }],
            categoryName: demo.category,
            woodType: demo.wood,
            dimensions: "Available in custom dimensions",
            stock: 12,
            isCustomizable: true,
            reviewCount: demo.reviews,
            isDemo: true,
          });
        } else if (requestError?.response?.status === 404) {
          setError("This product could not be found.");
        } else {
          setError("Live product data is unavailable.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProduct();
    return () => { active = false; };
  }, [id]);

  if (loading) return <LoadingState label="Loading product..." />;
  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-16">
        <EmptyState
          title="Product unavailable"
          description={error}
          action={<button type="button" onClick={() => navigate("/products")} className="mt-5 rounded-full bg-[#493326] px-5 py-2.5 text-sm font-bold text-white">Back to collection</button>}
        />
      </div>
    );
  }
  if (!product) return null;

  const images = product.images?.length
    ? product.images.map((image) => ({ url: image.imageUrl || image, alt: image.altText || product.name }))
    : [{ url: product.thumbnail || product.image, alt: product.name }];
  const mainImage = images[activeImage]?.url || images[0]?.url;
  const price = Number(product.basePrice || product.price || 0);
  const woodOptions = product.woodTypes?.length ? product.woodTypes : [{ name: product.woodType || "Available wood options" }];

  const wished = wishlist.some((item) => item.product.id === product.id);

  const handleCart = async () => {
    setBusy(true);
    setCartError("");
    setCartMessage("");
    try {
      await addItem(product, quantity);
      setCartMessage("Product added to your saved cart.");
    } catch (requestError) {
      setCartError(requestError.response?.data?.message || "Product could not be added to your cart. Sign in with a customer account to continue.");
    } finally {
      setBusy(false);
    }
  };

  const handleWishlist = async () => {
    setCartError("");
    setCartMessage("");
    try {
      const saved = await toggleWishlist(product);
      setCartMessage(saved ? "Product saved to your wishlist." : "Product removed from your wishlist.");
    } catch (requestError) {
      setCartError(requestError.response?.data?.message || "Wishlist could not be updated. Sign in with a customer account to continue.");
    }
  };

  const related = demoProducts.filter((item) => item.id !== id && item.category === (product.categoryName || product.category)).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-6">
      {product.isDemo && (
        <div className="mb-5 rounded-xl border border-[#D8C3A5] bg-[#F2EAD9] px-4 py-3 text-sm text-[#493326]">
          Demonstration product data is shown because live catalog data is unavailable.
        </div>
      )}
      <div className="grid gap-10 lg:grid-cols-[1.08fr_.92fr]">
        <div>
          <div className="group relative aspect-[4/4.2] overflow-hidden rounded-2xl bg-[#ECE5D8]">
            <SafeImage src={mainImage} alt={images[activeImage]?.alt || product.name} className="h-full w-full object-cover" />
            <button type="button" onClick={() => setPreviewOpen(true)} className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-white/95 text-[#493326] shadow" aria-label="Preview enlarged product image"><Maximize2 size={18} /></button>
          </div>
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {images.map((image, index) => (
                <button key={`${image.url}-${index}`} type="button" onClick={() => setActiveImage(index)} className={`aspect-square overflow-hidden rounded-xl border-2 ${activeImage === index ? "border-[#493326]" : "border-transparent"}`} aria-label={`Show product image ${index + 1}`}>
                  <SafeImage src={image.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:px-4">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#B58A50]">{product.categoryName || product.category?.name || product.category} · {product.woodType || "Solid wood"}</p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight text-[#493326]">{product.name}</h1>
          <div className="mt-4"><RatingStars rating={product.rating || 4.8} reviews={product.reviewCount || 0} /></div>
          <PriceDisplay value={price} className="mt-6 block text-3xl font-bold text-[#493326]" />
          <p className="mt-6 leading-7 text-[#81796F]">{product.description}</p>

          <div className="mt-7 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-[#E7DFCf] p-4"><Ruler size={18} className="text-[#B58A50]" /><p className="mt-2 font-semibold">Dimensions</p><p className="mt-1 text-[#81796F]">{product.dimensions || "Custom sizes available"}</p></div>
            <div className="rounded-xl border border-[#E7DFCf] p-4"><ShieldCheck size={18} className="text-[#B58A50]" /><p className="mt-2 font-semibold">Availability</p><p className="mt-1 text-[#81796F]">{product.stock > 0 ? "In stock" : "Made to order"}</p></div>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <div><p className="mb-3 text-sm font-semibold">Wood types</p><div className="flex flex-wrap gap-2">{woodOptions.map((wood) => <span key={wood.id || wood.name} className="rounded-full border border-[#DED5C7] px-3 py-2 text-xs font-semibold">{wood.name}</span>)}</div></div>
            <div><p className="mb-3 text-sm font-semibold">Finish</p><div className="flex gap-2"><span className="h-8 w-8 rounded-full bg-[#493326] ring-2 ring-white shadow" title="Walnut" /><span className="h-8 w-8 rounded-full bg-[#C6A98C]" title="Natural" /><span className="h-8 w-8 rounded-full bg-[#E0D6C5]" title="Light" /></div></div>
          </div>

          <div className="mt-7">
            <p className="mb-3 text-sm font-semibold">Quantity</p>
            <div className="flex h-12 w-32 items-center justify-between rounded-full border border-[#DED5C7] px-3">
              <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity"><Minus size={16} /></button>
              <span className="font-semibold">{quantity}</span>
              <button type="button" disabled={quantity >= product.stock} onClick={() => setQuantity((value) => value + 1)} aria-label="Increase quantity" className="disabled:opacity-40"><Plus size={16} /></button>
            </div>
          </div>

          {cartError && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{cartError} {cartError.includes("Authentication") && <button type="button" onClick={() => navigate("/login", { state: { from: `/products/${id}` } })} className="font-bold underline">Sign in</button>}</p>}
          {cartMessage && <p role="status" className="mt-5 rounded-xl border border-[#D8C3A5] bg-[#F2EAD9] px-4 py-3 text-sm text-[#493326]">{cartMessage}</p>}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button type="button" disabled={busy || product.stock < quantity} onClick={handleCart} className="flex-1 rounded-full bg-[#493326] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#35231c] disabled:opacity-50">{product.stock < 1 ? "Out of stock" : busy ? "Adding..." : "Add to Cart"}</button>
            <button type="button" onClick={() => navigate(`/customize/${id}`)} className="flex-1 rounded-full border border-[#493326] px-5 py-3.5 text-sm font-bold text-[#493326] hover:bg-[#493326] hover:text-white">Customize This Furniture</button>
            <button type="button" onClick={handleWishlist} className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border border-[#DED5C7] ${wished ? "bg-[#493326] text-white" : ""}`} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={wished}><Heart size={18} fill={wished ? "currentColor" : "none"} /></button>
          </div>
          <p className="mt-5 flex items-center gap-2 text-sm text-[#81796F]"><Truck size={17} className="text-[#B58A50]" /> Estimated delivery in 3–5 weeks</p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B58A50]">You may also like</p>
          <h2 className="mt-2 text-3xl font-semibold text-[#493326]">Related furniture</h2>
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{related.map((item) => <FeaturedProductCard key={item.id} product={item} />)}</div>
        </section>
      )}

      {previewOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#292521]/90 p-5" role="dialog" aria-modal="true" aria-label="Product image preview">
          <button type="button" onClick={() => setPreviewOpen(false)} className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full bg-white text-[#493326]" aria-label="Close image preview"><X /></button>
          <SafeImage src={mainImage} alt={product.name} className="max-h-[85vh] max-w-full rounded-xl object-contain" />
        </div>
      )}
    </div>
  );
}
