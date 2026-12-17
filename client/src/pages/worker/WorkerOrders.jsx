import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import api from "../../services/api";
import { WorkerEmpty, WorkerError, WorkerLoading, WorkerPage, WorkerPagination, WorkerPanel, WorkerStatus, workerDate, workerErrorMessage, workerOrderTitle, workerQuery, workerInputClass } from "./WorkerUI";

const assignmentStatusOptions = ["ASSIGNED", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
const orderStatusOptions = ["PENDING", "CONFIRMED", "CUSTOMIZATION_APPROVED", "IN_PRODUCTION", "READY_FOR_DELIVERY", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];

export default function WorkerOrders() {
  const productionOnly = useLocation().pathname.endsWith("/production");
  const [assignments, setAssignments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(productionOnly ? "IN_PROGRESS" : "");
  const [orderStatus, setOrderStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/worker/assignments?${workerQuery({ page, limit: 12, search, status, orderStatus })}`);
      setAssignments(response.data.data.items);
      setPagination(response.data.data.pagination);
    } catch (requestError) {
      setError(workerErrorMessage(requestError, "Assignments could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, [page, search, status, orderStatus]);

  useEffect(() => { loadAssignments(); }, [loadAssignments]);

  return (
    <WorkerPage title={productionOnly ? "Production queue" : "My assigned orders"} description={productionOnly ? "Orders that you have accepted and started in production." : "Only your own assignments are shown. Open an order to review its specifications and record production progress."}>
      <WorkerError message={error} onRetry={loadAssignments} />
      <WorkerPanel className="mt-6" title={productionOnly ? "Production work" : "My assignments"}>
        <div className="grid gap-3 border-b border-[#E5DDCF] p-4 md:grid-cols-[minmax(0,1fr)_200px_220px]">
          <label className="flex items-center gap-2 rounded-lg border border-[#DED5C7] px-3"><Search size={16} className="shrink-0 text-[#81796F]" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="w-full py-2.5 text-sm outline-none" placeholder="Search order, product or customer" /></label>
          <select className={workerInputClass} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter by assignment status"><option value="">All assignment states</option>{assignmentStatusOptions.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select>
          <select className={workerInputClass} value={orderStatus} onChange={(event) => { setOrderStatus(event.target.value); setPage(1); }} aria-label="Filter by order status"><option value="">All order states</option>{orderStatusOptions.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select>
        </div>
        {loading ? <WorkerLoading label="Loading assignments..." /> : assignments.length === 0 ? <WorkerEmpty>{productionOnly ? "No active production assignments match these filters." : "No assignments match these filters."}</WorkerEmpty> : (
          <div className="divide-y divide-[#E5DDCF]">
            {assignments.map((assignment) => (
              <article key={assignment.id} className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 gap-3">
                    {assignment.order?.items?.[0]?.product?.thumbnail && <img src={assignment.order.items[0].product.thumbnail} alt="" className="h-16 w-16 shrink-0 rounded-lg bg-[#F1E8DA] object-cover" />}
                    <div className="min-w-0">
                      <p className="text-xs text-[#81796F]">{assignment.order?.orderNumber || assignment.order?.id} · Assigned {workerDate(assignment.assignedAt)}</p>
                      <h3 className="mt-1 font-semibold text-[#493326]">{workerOrderTitle(assignment)}</h3>
                      <p className="mt-1 text-sm text-[#81796F]">{assignment.order?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0} item(s) · {assignment.order?.user?.name || "Customer"}</p>
                      <p className="mt-1 text-xs text-[#81796F]">{assignment.order?.address ? `${assignment.order.address.city}, ${assignment.order.address.state}` : "Delivery details available on order"}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end"><WorkerStatus status={assignment.status} /><WorkerStatus status={assignment.order?.status} /><Link to={`/worker/orders/${assignment.id}`} className="rounded-lg bg-[#493326] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#60432f]">Open work order</Link></div>
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#81796F]">
                  {assignment.order?.items?.slice(0, 3).map((item) => <span key={item.id}>{item.productName} × {item.quantity}</span>)}
                  {assignment.qualityStatus && <span>Quality inspection: {assignment.qualityStatus.toLowerCase()}</span>}
                </div>
              </article>
            ))}
          </div>
        )}
        {!loading && <WorkerPagination pagination={pagination} onPageChange={setPage} />}
      </WorkerPanel>
    </WorkerPage>
  );
}
