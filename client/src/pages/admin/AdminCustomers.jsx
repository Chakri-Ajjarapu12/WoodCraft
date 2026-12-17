import { useCallback, useEffect, useState } from "react";
import { Eye, Search, X } from "lucide-react";
import api from "../../services/api";
import { AdminPage, EmptyNotice, ErrorNotice, formatDate, formatMoney, inputClass, LoadingNotice, Pagination, Panel, queryString, responseError, secondaryButtonClass, StatusBadge } from "./AdminUI";

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [error, setError] = useState("");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/admin/customers?${queryString({ page, limit: 15, search })}`);
      setCustomers(response.data.data.items);
      setPagination(response.data.data.pagination);
    } catch (requestError) {
      setError(responseError(requestError, "Customers could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { loadCustomers(); }, [loadCustomers]);

  const openCustomer = async (id) => {
    setSelectedId(id);
    setDetailLoading(true);
    setError("");
    try {
      const response = await api.get(`/admin/customers/${id}`);
      setCustomer(response.data.data);
    } catch (requestError) {
      setCustomer(null);
      setError(responseError(requestError, "Customer details could not be loaded."));
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <AdminPage title="Customer management" description="View registered customer contact details and order history. Authentication secrets are never displayed.">
      <ErrorNotice error={error} onRetry={loadCustomers} />
      <div className={`mt-6 grid items-start gap-5 ${selectedId ? "xl:grid-cols-[minmax(0,1.3fr)_minmax(350px,.7fr)]" : ""}`}>
        <Panel title="Customers">
          <label className="flex items-center gap-2 border-b border-[#E5DDCF] px-4"><Search size={16} className="shrink-0 text-[#81796F]" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="w-full py-3 text-sm outline-none" placeholder="Search name, email or phone" /></label>
          {loading ? <LoadingNotice label="Loading customers..." /> : customers.length === 0 ? <EmptyNotice>No customers found.</EmptyNotice> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-[#FAF8F3] text-xs text-[#81796F]"><tr><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Status</th><th></th></tr></thead>
                <tbody>{customers.map((entry) => (
                  <tr key={entry.id} className={`border-t border-[#E5DDCF] ${entry.id === selectedId ? "bg-[#FAF8F3]" : ""}`}>
                    <td className="px-4 py-3"><p className="font-semibold text-[#493326]">{entry.name}</p><p className="text-xs text-[#81796F]">{entry.email}</p></td>
                    <td className="px-4 py-3">{entry.phone || "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#81796F]">{formatDate(entry.createdAt)}</td>
                    <td className="px-4 py-3">{entry.orderCount}</td>
                    <td className="px-4 py-3"><StatusBadge status={entry.isActive ? "ACTIVE" : "INACTIVE"} /></td>
                    <td className="px-4 py-3"><button onClick={() => openCustomer(entry.id)} className={secondaryButtonClass}><Eye size={15} />View</button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {!loading && <Pagination pagination={pagination} onPageChange={setPage} />}
        </Panel>

        {selectedId && <Panel title="Customer details" action={<button onClick={() => { setSelectedId(null); setCustomer(null); }} className="rounded-lg p-2 text-[#81796F] hover:bg-[#F1E8DA]" aria-label="Close customer details"><X size={18} /></button>}>
          {detailLoading ? <LoadingNotice label="Loading customer..." /> : customer && (
            <div className="max-h-[76vh] space-y-5 overflow-y-auto p-4 sm:p-5">
              <div><h2 className="text-lg font-semibold text-[#493326]">{customer.name}</h2><p className="mt-1 text-sm text-[#81796F]">{customer.email}</p><p className="text-sm text-[#81796F]">{customer.phone || "No phone on file"}</p><div className="mt-3 flex items-center justify-between"><StatusBadge status={customer.isActive ? "ACTIVE" : "INACTIVE"} /><span className="text-xs text-[#81796F]">Joined {formatDate(customer.createdAt)}</span></div></div>
              <div><h3 className="mb-3 text-sm font-semibold text-[#493326]">Order history ({customer.orders?.length || 0})</h3>{customer.orders?.length ? <div className="space-y-2">{customer.orders.map((order) => (
                <article key={order.id} className="rounded-lg border border-[#E5DDCF] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold text-[#493326]">{order.orderNumber || order.id}</p><StatusBadge status={order.status} /></div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[#81796F]"><span>{formatDate(order.createdAt)} · {order.paymentStatus}</span><span className="font-semibold text-[#493326]">{formatMoney(order.totalAmount)}</span></div>
                </article>
              ))}</div> : <p className="rounded-lg bg-[#FAF8F3] p-4 text-sm text-[#81796F]">No orders yet.</p>}</div>
            </div>
          )}
        </Panel>}
      </div>
    </AdminPage>
  );
}
