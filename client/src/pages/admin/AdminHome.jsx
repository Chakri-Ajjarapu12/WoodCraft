import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, IndianRupee, Package, PackageCheck, ShoppingBag, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { AdminPage, EmptyNotice, ErrorNotice, formatDate, formatMoney, LoadingNotice, Panel, StatusBadge } from "./AdminUI";

const metricCards = [
  { key: "totalSales", label: "Total sales", icon: IndianRupee, format: formatMoney },
  { key: "totalOrders", label: "Total orders", icon: ShoppingBag },
  { key: "totalCustomers", label: "Customers", icon: Users },
  { key: "totalProducts", label: "Products", icon: Package },
  { key: "pendingOrders", label: "Pending orders", icon: PackageCheck },
];

export default function AdminHome() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/admin/dashboard");
      setDashboard(response.data.data);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || "Dashboard data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  return (
    <AdminPage eyebrow="Overview" title="Admin dashboard" description="A live overview of WoodCraft orders, customers, products and sales.">
      <ErrorNotice error={error} onRetry={loadDashboard} />
      {loading ? <Panel className="mt-6"><LoadingNotice label="Loading dashboard data..." /></Panel> : dashboard && (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {metricCards.map(({ key, label, icon: Icon, format }) => (
              <article key={key} className="rounded-xl border border-[#E5DDCF] bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-[#81796F]">{label}</p>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F1E8DA] text-[#493326]"><Icon size={17} /></span>
                </div>
                <p className="mt-3 text-2xl font-bold text-[#493326]">{format ? format(dashboard.metrics[key]) : Number(dashboard.metrics[key] || 0).toLocaleString("en-IN")}</p>
              </article>
            ))}
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.7fr]">
            <Panel title="Order status summary">
              <div className="space-y-4 p-4 sm:p-5">
                {Object.entries(dashboard.statusSummary || {}).map(([status, count]) => {
                  const total = Math.max(1, ...Object.values(dashboard.statusSummary || {}).map(Number));
                  return (
                    <div key={status}>
                      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                        <span className="text-[#493326]">{status.replaceAll("_", " ")}</span><span className="font-semibold">{count}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#F1E8DA]"><div className="h-full rounded-full bg-[#B58A50]" style={{ width: `${Math.min(100, Number(count) / total * 100)}%` }} /></div>
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel title="Recent orders" action={<button onClick={() => navigate("/admin/orders")} className="inline-flex items-center gap-1 text-sm font-semibold text-[#805b34] hover:text-[#493326]">All orders<ArrowUpRight size={15} /></button>}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-[#FAF8F3] text-xs text-[#81796F]"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Placed</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th></tr></thead>
                  <tbody>
                    {dashboard.recentOrders?.map((order) => (
                      <tr key={order.id} onClick={() => navigate("/admin/orders")} className="cursor-pointer border-t border-[#E5DDCF] hover:bg-[#FAF8F3]">
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#493326]">{order.orderNumber || order.id}</td>
                        <td className="px-4 py-3">{order.user?.name || "Customer"}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-[#81796F]">{formatDate(order.createdAt)}</td>
                        <td className="whitespace-nowrap px-4 py-3">{formatMoney(order.totalAmount)}</td>
                        <td className="px-4 py-3"><StatusBadge status={order.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!dashboard.recentOrders?.length && <EmptyNotice>No orders have been placed yet.</EmptyNotice>}
              </div>
            </Panel>
          </div>
        </>
      )}
    </AdminPage>
  );
}
