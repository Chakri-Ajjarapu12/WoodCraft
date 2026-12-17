import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Clock3, Heart, ShoppingBag, Truck, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import DashboardStatCard from "../../components/ui/DashboardStatCard";
import LoadingState from "../../components/common/LoadingState";

const statusLabel = (status) => ({
  PENDING: "Order placed",
  CONFIRMED: "Confirmed",
  CUSTOMIZATION_APPROVED: "Customization approved",
  PROCESSING: "Processing",
  IN_PRODUCTION: "In production",
  QUALITY_CHECK: "Quality check",
  READY_FOR_DELIVERY: "Ready for delivery",
  SHIPPED: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
}[status] || status?.replaceAll("_", " "));

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/dashboard")
      .then((response) => { if (active) setDashboard(response.data.data); })
      .catch((requestError) => { if (active) setError(requestError.response?.data?.message || "Your dashboard could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <div className="mx-auto max-w-7xl px-5 py-16"><LoadingState label="Loading your dashboard..." /></div>;
  if (!dashboard) return <div className="mx-auto max-w-7xl px-5 py-16"><p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">{error}</p></div>;

  const { profile, stats, recentOrders } = dashboard;
  const preferences = profile.dashboardPreferences || {};
  const displayName = profile.displayName || profile.name;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-6">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div><p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B58A50]">Customer dashboard</p><h1 className="mt-2 text-4xl font-semibold text-[#493326]">Welcome back, {displayName}</h1><p className="mt-2 max-w-xl text-sm leading-6 text-[#81796F]">{profile.aboutMe || "Every home has a story. Update About Me from your profile to personalize this space."}</p></div>
        <Link to="/profile" className="flex items-center gap-2 text-sm font-bold text-[#493326]">Manage profile <ArrowRight size={16} /></Link>
      </div>

      <div className={`mt-8 grid gap-4 sm:grid-cols-2 ${stats.profileCompletion >= 100 ? "lg:grid-cols-4" : "lg:grid-cols-4"}`}>
        <DashboardStatCard icon={ShoppingBag} label="Total orders" value={String(stats.totalOrders)} detail="All purchases" />
        <DashboardStatCard icon={Clock3} label="Pending orders" value={String(stats.pendingOrders)} detail="Active in the workshop" />
        <DashboardStatCard icon={CheckCircle2} label="Delivered" value={String(stats.deliveredOrders)} detail="Delivered successfully" />
        <article className="rounded-2xl border border-[#E7DFCf] bg-white p-6">
          <div className="flex items-center justify-between"><div><p className="text-xs uppercase tracking-[0.16em] text-[#B58A50]">Profile</p><h2 className="mt-2 text-2xl font-semibold text-[#493326]">{stats.profileCompletion}%</h2></div>{profile.profilePicture ? <img src={profile.profilePicture} alt="" className="h-14 w-14 rounded-full object-cover" /> : <div className="grid h-14 w-14 place-items-center rounded-full bg-[#493326] text-white"><UserRound size={22} /></div>}</div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#EEE7DA]"><div className="h-full rounded-full bg-[#B58A50]" style={{ width: `${stats.profileCompletion}%` }} /></div>
          <Link to="/profile" className="mt-4 inline-block text-xs font-bold text-[#493326]">Complete profile</Link>
        </article>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        {preferences.showRecentOrders !== false && <section className="rounded-2xl border border-[#E7DFCf] bg-white p-5 md:p-6"><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#B58A50]">Order activity</p><h2 className="mt-2 text-xl font-semibold text-[#493326]">Recent orders</h2></div><Link to="/orders" className="text-sm font-bold text-[#493326]">View all</Link></div>
          <div className="mt-5 space-y-3">{recentOrders.length ? recentOrders.map((order) => <Link key={order.id} to={`/orders/${order.id}`} className="flex flex-col gap-3 rounded-xl border border-[#E7DFCf] p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs text-[#81796F]">{order.orderNumber} · {new Date(order.createdAt).toLocaleDateString()}</p><p className="mt-1 font-semibold text-[#493326]">{order.items.map((item) => `${item.productName} × ${item.quantity}`).join(", ") || "WoodCraft order"}</p></div><div className="flex items-center justify-between gap-4"><span className="rounded-full bg-[#F1E8DA] px-3 py-1 text-xs font-bold text-[#493326]">{statusLabel(order.status)}</span><Truck size={17} className="text-[#B58A50]" /></div></Link>) : <div className="rounded-xl border border-dashed border-[#DED5C7] p-6 text-sm text-[#81796F]">No orders yet. Your recent purchases will appear here.</div>}</div>
        </section>}

        <aside className="space-y-4"><h2 className="font-semibold text-[#493326]">Quick actions</h2>{[
          { label: "Track an order", detail: `${stats.pendingOrders} active`, to: "/orders", icon: Truck },
          ...(preferences.showCart !== false ? [{ label: "Open cart", detail: `${stats.cartItems} items`, to: "/cart", icon: ShoppingBag }] : []),
          ...(preferences.showWishlist !== false ? [{ label: "Saved wishlist", detail: `${stats.wishlistItems} pieces`, to: "/wishlist", icon: Heart }] : []),
          { label: "Browse furniture", detail: "Explore the collection", to: "/products", icon: ArrowRight },
        ].map((action) => { const Icon = action.icon; return <Link key={action.label} to={action.to} className="flex items-center justify-between rounded-xl border border-[#E7DFCf] bg-white px-4 py-4 text-sm text-[#493326] hover:border-[#B58A50]"><span className="flex items-center gap-3"><Icon size={17} className="text-[#B58A50]" /><span><strong className="block">{action.label}</strong><small className="mt-1 block text-[#81796F]">{action.detail}</small></span></span><ArrowRight size={16} /></Link>; })}</aside>
      </div>
    </div>
  );
}
