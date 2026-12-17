import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import PriceDisplay from "../../components/common/PriceDisplay";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import api from "../../services/api";

const statusLabel = (status) => ({
  PENDING: "Order placed",
  CONFIRMED: "Order confirmed",
  CUSTOMIZATION_APPROVED: "Processing",
  PROCESSING: "Processing",
  IN_PRODUCTION: "In production",
  QUALITY_CHECK: "Quality check",
  READY_FOR_DELIVERY: "Ready for delivery",
  SHIPPED: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
}[status] || status?.replaceAll("_", " "));

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/orders");
      setOrders(response.data.data.items);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Your orders could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 lg:px-6">
      <h1 className="text-4xl font-semibold text-[#493326]">My orders</h1>
      <p className="mt-2 text-sm text-[#81796F]">View your purchases and follow each piece through the workshop and delivery.</p>
      {loading ? <div className="mt-8"><LoadingState label="Loading your orders..." /></div>
        : error ? <div role="alert" className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"><p>{error}</p><button type="button" onClick={loadOrders} className="mt-3 font-semibold underline">Try again</button></div>
          : orders.length === 0 ? <div className="mt-8"><EmptyState title="No orders yet" description="Your placed orders will appear here with their delivery progress." action={<Link to="/products" className="mt-6 inline-block rounded-full bg-[#493326] px-6 py-3 text-sm font-bold text-white">Explore furniture</Link>} /></div>
            : <div className="mt-8 space-y-4">{orders.map((order) => (
              <article key={order.id} className="rounded-xl border border-[#E7DFCf] bg-white p-5 hover:border-[#B58A50]">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs text-[#81796F]">{new Date(order.createdAt).toLocaleDateString()} · Order #{order.orderNumber}</p>
                    <h2 className="mt-2 font-semibold text-[#493326]">{order.items.map((item) => `${item.productName} × ${item.quantity}`).join(", ")}</h2>
                    <p className="mt-2 text-sm text-[#81796F]">Payment on delivery · {order.paymentStatus === "PAID" ? "Paid" : "Due on delivery"}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="rounded-full bg-[#F1E8DA] px-3 py-1 text-xs font-bold text-[#493326]">{statusLabel(order.status)}</span>
                    <PriceDisplay value={order.totalAmount} className="font-bold" />
                    <Link to={`/orders/${order.id}`} className="inline-flex items-center gap-2 rounded-full bg-[#493326] px-4 py-2.5 text-sm font-bold text-white">Track order <ArrowRight size={15} /></Link>
                  </div>
                </div>
              </article>
            ))}</div>}
    </div>
  );
}
