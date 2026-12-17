import { useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import PriceDisplay from "../../components/common/PriceDisplay";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import SafeImage from "../../components/common/SafeImage";

export default function Cart() {
  const { items, subtotal, delivery, total, updateQuantity, removeItem, loading, error, refresh } = useCart();
  const [notice, setNotice] = useState("");
  const [busyItem, setBusyItem] = useState("");

  const update = async (operation, successMessage) => {
    setNotice("");
    try {
      await operation();
      setNotice(successMessage);
    } catch {
      setNotice("");
    }
  };

  if (loading) return <LoadingState label="Loading your cart..." />;
  if (error && !items.length) {
    return <div className="mx-auto max-w-7xl px-5 py-16"><EmptyState title="Cart could not be loaded" description={error} action={<button type="button" onClick={refresh} className="mt-5 rounded-full bg-[#493326] px-5 py-2.5 text-sm font-bold text-white">Try again</button>} /></div>;
  }
  if (!items.length) return <div className="mx-auto max-w-7xl px-5 py-16"><EmptyState title="Your cart is ready for something beautiful" description="Your cart is saved to your account. Explore our handcrafted collection and add a piece to begin." action={<Link to="/products" className="mt-6 inline-block rounded-full bg-[#493326] px-6 py-3 text-sm font-bold text-white">Explore furniture</Link>} /></div>;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-6">
      <h1 className="text-4xl font-semibold text-[#493326]">Your cart</h1>
      <p className="mt-2 text-sm text-[#81796F]">Your selected furniture is saved to your account.</p>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-4 rounded-lg bg-[#F2EAD9] px-4 py-3 text-sm text-[#493326]">{notice}</p>}
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {items.map((item) => (
            <article key={item.id} className="flex flex-col gap-4 rounded-xl border border-[#E7DFCf] bg-white p-4 sm:flex-row">
              <SafeImage src={item.product.image} alt={item.product.name} className="h-28 w-full rounded-lg object-cover sm:w-28" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#B58A50]">{item.product.category}</p>
                <h2 className="mt-1 font-semibold text-[#493326]">{item.product.name}</h2>
                {item.customization && (
                  <div className="mt-2 space-y-1 text-xs text-[#81796F]">
                    <p>{item.customization.woodType?.name || "Standard wood"} · {item.customization.width} × {item.customization.height} × {item.customization.depth} {item.customization.unit}</p>
                    {(item.customization.color || item.customization.finish) && <p>{[item.customization.color, item.customization.finish].filter(Boolean).join(" · ")}</p>}
                    {item.customization.notes && <p className="whitespace-pre-line">{item.customization.notes}</p>}
                  </div>
                )}
                <p className="mt-3 text-sm text-[#81796F]">Unit price: <PriceDisplay value={item.unitPrice} /></p>
                <div className="mt-3 flex items-center justify-between gap-4">
                  <div className="flex h-9 items-center gap-4 rounded-full border border-[#DED5C7] px-3">
                    <button type="button" disabled={busyItem === item.id || item.quantity <= 1} onClick={() => { setBusyItem(item.id); update(() => updateQuantity(item.id, item.quantity - 1), "Cart quantity updated.").finally(() => setBusyItem("")); }} aria-label="Decrease quantity" className="disabled:opacity-40"><Minus size={14} /></button>
                    <span className="text-sm font-semibold">{item.quantity}</span>
                    <button type="button" disabled={busyItem === item.id || item.quantity >= item.product.stock} onClick={() => { setBusyItem(item.id); update(() => updateQuantity(item.id, item.quantity + 1), "Cart quantity updated.").finally(() => setBusyItem("")); }} aria-label="Increase quantity" className="disabled:opacity-40"><Plus size={14} /></button>
                  </div>
                  <button type="button" disabled={busyItem === item.id} onClick={() => { setBusyItem(item.id); update(() => removeItem(item.id), "Item removed from cart.").finally(() => setBusyItem("")); }} className="text-[#81796F] hover:text-red-700 disabled:opacity-50" aria-label={`Remove ${item.product.name}`}><Trash2 size={17} /></button>
                  <p className="font-bold text-[#493326]"><PriceDisplay value={item.lineSubtotal} /></p>
                </div>
              </div>
            </article>
          ))}
        </div>
        <aside className="h-fit rounded-xl border border-[#E7DFCf] bg-white p-6">
          <h2 className="font-semibold text-[#493326]">Order summary</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex justify-between"><dt className="text-[#81796F]">Subtotal</dt><dd><PriceDisplay value={subtotal} /></dd></div>
            <div className="flex justify-between"><dt className="text-[#81796F]">Delivery</dt><dd>{delivery === 0 ? "Free" : <PriceDisplay value={delivery} />}</dd></div>
            <div className="flex justify-between border-t border-[#E7DFCf] pt-4 text-base font-bold"><dt>Total</dt><dd><PriceDisplay value={total} /></dd></div>
          </dl>
          <Link to="/checkout" className="mt-6 block rounded-full bg-[#493326] px-5 py-3.5 text-center text-sm font-bold text-white">Continue to checkout</Link>
        </aside>
      </div>
    </div>
  );
}
