import { useRef, useState } from "react";
import { Banknote, Check } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import PriceDisplay from "../../components/common/PriceDisplay";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import api from "../../services/api";

const addressFields = [
  { key: "fullName", label: "Full name", placeholder: "Your full name" },
  { key: "phone", label: "Phone", placeholder: "+91 98765 43210" },
  { key: "addressLine1", label: "Address", placeholder: "Street and house number", wide: true },
  { key: "addressLine2", label: "Address line 2 (optional)", placeholder: "Apartment, landmark, etc.", wide: true, optional: true },
  { key: "city", label: "City", placeholder: "Bengaluru" },
  { key: "state", label: "State", placeholder: "Karnataka" },
  { key: "postalCode", label: "Postal code", placeholder: "560001" },
];

export default function Checkout() {
  const { items, subtotal, delivery, total, loading, refresh } = useCart();
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const idempotencyKey = useRef(globalThis.crypto.randomUUID());

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const address = Object.fromEntries(addressFields.map(({ key }) => [key, String(form.get(key) || "").trim()]));
    const nextErrors = {};
    addressFields.filter((field) => !field.optional).forEach(({ key }) => {
      if (!address[key]) nextErrors[key] = "Required";
    });
    setErrors(nextErrors);
    setMessage("");
    if (Object.keys(nextErrors).length || submitting) return;

    setSubmitting(true);
    try {
      const response = await api.post("/orders", { address }, {
        headers: { "Idempotency-Key": idempotencyKey.current },
      });
      await refresh();
      navigate(`/orders/${response.data.data.id}`);
    } catch (requestError) {
      setMessage(requestError.response?.data?.message || "Your order could not be placed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Loading your cart..." />;
  if (!items.length) {
    return <div className="mx-auto max-w-7xl px-5 py-16"><EmptyState title="Your cart is empty" description="Add furniture to your cart before placing an order." action={<Link to="/products" className="mt-6 inline-block rounded-full bg-[#493326] px-6 py-3 text-sm font-bold text-white">Explore furniture</Link>} /></div>;
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-7xl px-5 py-10 lg:px-6">
      <h1 className="text-4xl font-semibold text-[#493326]">Checkout</h1>
      <p className="mt-2 text-sm text-[#81796F]">Review your delivery details and place your order securely.</p>
      {message && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{message}</p>}
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="rounded-xl border border-[#E7DFCf] bg-white p-6">
            <h2 className="font-semibold text-[#493326]">Delivery address</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {addressFields.map((field) => (
                <label key={field.key} className={`${field.wide ? "md:col-span-2" : ""} text-sm font-semibold`}>
                  {field.label}
                  <input name={field.key} autoComplete={field.key} placeholder={field.placeholder} className={`mt-2 w-full rounded-lg border px-3 py-3 font-normal outline-none ${errors[field.key] ? "border-red-500" : "border-[#DED5C7]"}`} />
                  {errors[field.key] && <span className="mt-1 block text-xs text-red-600">{errors[field.key]}</span>}
                </label>
              ))}
            </div>
          </section>
          <section className="rounded-xl border border-[#E7DFCf] bg-[#FAF8F3] p-6">
            <h2 className="flex items-center gap-2 font-semibold text-[#493326]"><Banknote size={20} className="text-[#B58A50]" />Payment on delivery</h2>
            <p className="mt-3 text-sm leading-6 text-[#635b52]">Pay when your furniture is delivered. No online payment is collected when you place this order.</p>
          </section>
        </div>
        <aside className="h-fit rounded-xl border border-[#E7DFCf] bg-white p-6">
          <h2 className="font-semibold text-[#493326]">Order summary</h2>
          <div className="mt-5 space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex gap-3">
                <img src={item.product.image} alt="" className="h-14 w-14 rounded-lg object-cover" />
                <div className="flex-1"><p className="text-sm font-semibold">{item.product.name}</p><p className="text-xs text-[#81796F]">Qty {item.quantity}</p></div>
                <PriceDisplay value={item.lineSubtotal} className="text-sm font-semibold" />
              </div>
            ))}
          </div>
          <dl className="mt-6 space-y-3 border-t border-[#E7DFCf] pt-5 text-sm">
            <div className="flex justify-between"><dt className="text-[#81796F]">Subtotal</dt><dd><PriceDisplay value={subtotal} /></dd></div>
            <div className="flex justify-between"><dt className="text-[#81796F]">Delivery</dt><dd>{delivery ? <PriceDisplay value={delivery} /> : "Free"}</dd></div>
            <div className="flex justify-between border-t border-[#E7DFCf] pt-4 text-base font-bold"><dt>Total due on delivery</dt><dd><PriceDisplay value={total} /></dd></div>
          </dl>
          <button type="submit" disabled={submitting} className="mt-6 w-full rounded-full bg-[#493326] px-5 py-3.5 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-60">
            {submitting ? "Placing order..." : <><Check size={16} className="mr-2 inline" />Place order</>}
          </button>
        </aside>
      </div>
    </form>
  );
}
