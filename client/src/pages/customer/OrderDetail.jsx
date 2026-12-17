import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Circle, MapPin, PackageCheck } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import PriceDisplay from "../../components/common/PriceDisplay";
import LoadingState from "../../components/common/LoadingState";
import api from "../../services/api";

const stages = [
  { key: "ORDER_PLACED", label: "Order placed", statuses: ["PENDING"] },
  { key: "ORDER_CONFIRMED", label: "Order confirmed", statuses: ["CONFIRMED"] },
  { key: "PROCESSING", label: "Processing", statuses: ["CUSTOMIZATION_APPROVED", "PROCESSING"] },
  { key: "IN_PRODUCTION", label: "In production", statuses: ["IN_PRODUCTION"] },
  { key: "QUALITY_CHECK", label: "Quality check", statuses: ["QUALITY_CHECK"] },
  { key: "READY_FOR_DELIVERY", label: "Ready for delivery", statuses: ["READY_FOR_DELIVERY"] },
  { key: "OUT_FOR_DELIVERY", label: "Out for delivery", statuses: ["SHIPPED"] },
  { key: "DELIVERED", label: "Delivered", statuses: ["DELIVERED"] },
];

const dateTime = (date) => date ? new Date(date).toLocaleString() : "Awaiting update";
const money = (value) => <PriceDisplay value={value} />;
const statusLabel = (status) => status === "SHIPPED"
  ? "OUT FOR DELIVERY"
  : status?.replaceAll("_", " ");

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/orders/${id}`);
      setOrder(response.data.data);
    } catch (requestError) {
      setOrder(null);
      setError(requestError.response?.data?.message || "Order tracking could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadOrder(); }, [loadOrder]);

  const timeline = useMemo(() => {
    if (!order) return [];
    const history = order.statusHistory || [];
    const cancelled = order.status === "CANCELLED";
    const displayStages = cancelled
      ? [...stages, { key: "CANCELLED", label: "Cancelled", statuses: ["CANCELLED"] }]
      : stages;
    const statusIndexes = Object.fromEntries(stages.flatMap((stage, index) => stage.statuses.map((status) => [status, index])));
    let activeIndex = statusIndexes[order.status];
    if (cancelled || order.status === "REFUNDED") {
      activeIndex = Math.max(-1, ...history.filter((entry) => entry.status !== "CANCELLED" && entry.status !== "REFUNDED")
        .map((entry) => statusIndexes[entry.status] ?? -1));
    }
    return displayStages.map((stage, index) => {
      const update = [...history].reverse().find((entry) => stage.statuses.includes(entry.status));
      return {
        ...stage,
        index,
        update,
        completed: cancelled ? index <= activeIndex : index < activeIndex,
        current: cancelled ? index === displayStages.length - 1 : index === activeIndex,
      };
    });
  }, [order]);

  if (loading) return <LoadingState label="Loading order tracking..." />;
  if (error || !order) {
    return <div className="mx-auto max-w-5xl px-5 py-16"><div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"><p>{error || "Order not found."}</p><div className="mt-3 flex gap-4"><button type="button" onClick={loadOrder} className="font-semibold underline">Try again</button><Link to="/orders" className="font-semibold underline">My orders</Link></div></div></div>;
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 lg:px-6">
      <Link to="/orders" className="text-sm font-semibold text-[#805b34] hover:text-[#493326]">← My orders</Link>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm text-[#81796F]">Order #{order.orderNumber}</p><h1 className="mt-1 text-4xl font-semibold text-[#493326]">Order tracking</h1></div>
        <span className="w-fit rounded-full bg-[#493326] px-4 py-2 text-xs font-bold text-white">{statusLabel(order.status)}</span>
      </div>

      <section className="mt-8 rounded-xl border border-[#E7DFCf] bg-white p-6 md:p-8">
        <div className="grid gap-5 sm:grid-cols-3">
          <div><p className="text-xs uppercase tracking-wider text-[#B58A50]">Order date</p><p className="mt-1 font-semibold text-[#493326]">{dateTime(order.createdAt)}</p></div>
          <div><p className="text-xs uppercase tracking-wider text-[#B58A50]">Estimated delivery</p><p className="mt-1 font-semibold text-[#493326]">{order.estimatedDeliveryDate ? new Date(order.estimatedDeliveryDate).toLocaleDateString() : "To be confirmed"}</p></div>
          <div><p className="text-xs uppercase tracking-wider text-[#B58A50]">Payment</p><p className="mt-1 font-semibold text-[#493326]">Payment on delivery · {order.paymentStatus === "PAID" ? "Paid" : "Due on delivery"}</p></div>
        </div>

        {order.status === "CANCELLED" && <p role="status" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">This order was cancelled.</p>}
        <ol className="mt-10">
          {timeline.map((stage, index) => (
            <li key={stage.key} className="relative grid grid-cols-[36px_1fr] gap-4 pb-8 last:pb-0">
              {index < timeline.length - 1 && <span aria-hidden="true" className={`absolute bottom-0 left-[17px] top-9 w-px ${stage.completed ? "bg-[#493326]" : "bg-[#DED5C7]"}`} />}
              <span className={`z-10 grid h-9 w-9 place-items-center rounded-full ${stage.completed || stage.current ? "bg-[#493326] text-white" : "border border-[#DED5C7] bg-white text-[#81796F]"}`}>
                {stage.completed ? <Check size={16} /> : stage.current ? <PackageCheck size={16} /> : <Circle size={13} />}
              </span>
              <div className="pt-1">
                <p className={`font-semibold ${stage.completed || stage.current ? "text-[#493326]" : "text-[#81796F]"}`}>{stage.label}{stage.current && <span className="ml-2 rounded-full bg-[#F1E8DA] px-2 py-1 text-[10px] uppercase tracking-wide text-[#805b34]">Current</span>}</p>
                <p className="mt-1 text-xs text-[#81796F]">{stage.update ? dateTime(stage.update.createdAt) : stage.index === 0 ? dateTime(order.createdAt) : "Awaiting update"}</p>
                {stage.update?.notes && <p className="mt-1 text-sm text-[#635b52]">{stage.update.notes}</p>}
              </div>
            </li>
          ))}
        </ol>
        {!!order.statusHistory?.length && <details className="mt-8 border-t border-[#E7DFCf] pt-5"><summary className="cursor-pointer text-sm font-semibold text-[#493326]">All order updates ({order.statusHistory.length})</summary><ol className="mt-4 space-y-3">{order.statusHistory.map((entry) => <li key={entry.id} className="border-l-2 border-[#D8C3A5] pl-3"><p className="text-sm font-semibold text-[#493326]">{entry.status.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-[#81796F]">{dateTime(entry.createdAt)}</p>{entry.notes && <p className="mt-1 text-sm text-[#635b52]">{entry.notes}</p>}</li>)}</ol></details>}
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-[#E7DFCf] bg-white p-6">
          <h2 className="font-semibold text-[#493326]">Furniture and customization</h2>
          <div className="mt-4 space-y-4">
            {order.items.map((item) => {
              const details = item.customizationDetails || {};
              const dimensions = details.dimensions;
              return <article key={item.id} className="border-b border-[#F0EADF] pb-4 last:border-0 last:pb-0">
                <div className="flex items-start gap-3">{item.product?.thumbnail && <img src={item.product.thumbnail} alt="" className="h-14 w-14 rounded-lg object-cover" />}<div className="min-w-0 flex-1"><p className="font-semibold text-[#493326]">{item.productName}</p><p className="mt-1 text-sm text-[#81796F]">Quantity {item.quantity} · {money(item.unitPrice)} each</p></div><p className="font-semibold">{money(item.totalPrice)}</p></div>
                {dimensions && <dl className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-[#FAF8F3] p-3 text-xs"><div><dt className="text-[#81796F]">Dimensions</dt><dd className="mt-1 font-medium">{dimensions.width} × {dimensions.height} × {dimensions.depth} {dimensions.unit}</dd></div>{details.woodType?.name && <div><dt className="text-[#81796F]">Wood</dt><dd className="mt-1 font-medium">{details.woodType.name}</dd></div>}{details.color && <div><dt className="text-[#81796F]">Color</dt><dd className="mt-1 font-medium">{details.color}</dd></div>}{details.finish && <div><dt className="text-[#81796F]">Finish</dt><dd className="mt-1 font-medium">{details.finish}</dd></div>}{details.notes && <div className="col-span-2"><dt className="text-[#81796F]">Specifications and notes</dt><dd className="mt-1 whitespace-pre-line font-medium">{details.notes}</dd></div>}</dl>}
              </article>;
            })}
          </div>
          <div className="mt-5 flex justify-between border-t border-[#E7DFCf] pt-4 font-bold text-[#493326]"><span>Total due on delivery</span><span>{money(order.totalAmount)}</span></div>
        </section>
        <section className="rounded-xl border border-[#E7DFCf] bg-white p-6">
          <h2 className="flex items-center gap-2 font-semibold text-[#493326]"><MapPin size={18} className="text-[#B58A50]" />Delivery address</h2>
          <address className="mt-4 not-italic text-sm leading-6 text-[#635b52]">{order.address.fullName}<br />{order.address.phone}<br />{order.address.addressLine1}{order.address.addressLine2 && <><br />{order.address.addressLine2}</>}<br />{order.address.city}, {order.address.state} {order.address.postalCode}<br />{order.address.country}</address>
        </section>
      </div>
    </div>
  );
}
