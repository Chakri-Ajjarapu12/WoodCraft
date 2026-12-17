import { useCallback, useEffect, useState } from "react";
import { ClipboardCheck, Eye, Plus, Search, X } from "lucide-react";
import { useLocation } from "react-router-dom";
import api from "../../services/api";
import { AdminPage, EmptyNotice, ErrorNotice, Field, formatDate, formatMoney, inputClass, LoadingNotice, Pagination, Panel, primaryButtonClass, queryString, responseError, secondaryButtonClass, StatusBadge } from "./AdminUI";

export default function AdminOrders() {
  const customOnly = useLocation().pathname.endsWith("/custom-orders");
  const listPath = customOnly ? "/admin/custom-orders" : "/admin/orders";
  const [orders, setOrders] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [order, setOrder] = useState(null);
  const [nextStatus, setNextStatus] = useState("");
  const [statusNotes, setStatusNotes] = useState("");
  const [workerId, setWorkerId] = useState("");
  const [assignmentNotes, setAssignmentNotes] = useState("");
  const [expectedCompletionDate, setExpectedCompletionDate] = useState("");
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState("");
  const [savingDeliveryDate, setSavingDeliveryDate] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingAssignment, setSavingAssignment] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`${listPath}?${queryString({ page, limit: 12, search, status })}`);
      setOrders(response.data.data.items);
      setPagination(response.data.data.pagination);
    } catch (requestError) {
      setError(responseError(requestError, "Orders could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, [listPath, page, search, status]);

  const loadOrderDetail = useCallback(async (id) => {
    setSelectedId(id);
    setDetailLoading(true);
    setError("");
    try {
      const response = await api.get(`/admin/orders/${id}`);
      setOrder(response.data.data);
      setNextStatus(response.data.data.allowedTransitions?.[0] || "");
      setEstimatedDeliveryDate(response.data.data.estimatedDeliveryDate?.slice(0, 10) || "");
    } catch (requestError) {
      setOrder(null);
      setError(responseError(requestError, "Order details could not be loaded."));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);
  useEffect(() => {
    api.get("/admin/workers?active=true&limit=100")
      .then((response) => setWorkers(response.data.data.items))
      .catch((requestError) => setError(responseError(requestError, "Worker list could not be loaded.")));
  }, []);

  const changeOrderStatus = async (targetStatus) => {
    if (!selectedId || !targetStatus) return;
    setSavingStatus(true);
    setError("");
    setNotice("");
    try {
      await api.patch(`/admin/orders/${selectedId}/status`, { status: targetStatus, notes: statusNotes });
      setNotice(`Order status changed to ${targetStatus.replaceAll("_", " ")}.`);
      setStatusNotes("");
      await Promise.all([loadOrderDetail(selectedId), loadOrders()]);
    } catch (requestError) {
      setError(responseError(requestError, "The order status could not be updated."));
    } finally {
      setSavingStatus(false);
    }
  };

  const assignWorker = async (event) => {
    event.preventDefault();
    if (!selectedId) return;
    setSavingAssignment(true);
    setError("");
    setNotice("");
    try {
      await api.post(`/admin/orders/${selectedId}/assignments`, {
        workerId,
        notes: assignmentNotes,
        expectedCompletionDate: expectedCompletionDate || undefined,
      });
      setNotice("Worker assigned to order.");
      setWorkerId("");
      setAssignmentNotes("");
      setExpectedCompletionDate("");
      await loadOrderDetail(selectedId);
    } catch (requestError) {
      setError(responseError(requestError, "The worker could not be assigned."));
    } finally {
      setSavingAssignment(false);
    }
  };

  const updateAssignment = async (assignmentId, targetStatus) => {
    setError("");
    setNotice("");
    try {
      await api.patch(`/admin/assignments/${assignmentId}`, { status: targetStatus });
      setNotice(`Worker assignment marked ${targetStatus.toLowerCase().replaceAll("_", " ")}.`);
      await loadOrderDetail(selectedId);
    } catch (requestError) {
      setError(responseError(requestError, "The assignment could not be updated."));
    }
  };

  const saveEstimatedDeliveryDate = async (event) => {
    event.preventDefault();
    if (!selectedId) return;
    setSavingDeliveryDate(true);
    setError("");
    setNotice("");
    try {
      await api.patch(`/admin/orders/${selectedId}/delivery-date`, {
        estimatedDeliveryDate: estimatedDeliveryDate || null,
      });
      setNotice("Estimated delivery date updated.");
      await Promise.all([loadOrderDetail(selectedId), loadOrders()]);
    } catch (requestError) {
      setError(responseError(requestError, "The estimated delivery date could not be updated."));
    } finally {
      setSavingDeliveryDate(false);
    }
  };

  const renderCustomDetails = (details) => {
    if (!details || typeof details !== "object" || !Object.keys(details).length) return <span className="text-[#81796F]">Standard product</span>;
    return <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-[#FAF8F3] p-3 text-xs text-[#493326]">{JSON.stringify(details, null, 2)}</pre>;
  };

  return (
    <AdminPage title={customOnly ? "Custom furniture requests" : "Order management"} description={customOnly ? "Review custom specifications, approve requests or reject them safely." : "Review customer orders, update valid statuses and assign workshop staff."}>
      <ErrorNotice error={error} onRetry={loadOrders} />
      {notice && <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}
      <div className={`mt-6 grid items-start gap-5 ${selectedId ? "2xl:grid-cols-[minmax(0,1.05fr)_minmax(430px,.95fr)]" : ""}`}>
        <Panel title={customOnly ? "Custom requests" : "Orders"}>
          <div className="flex flex-col gap-3 border-b border-[#E5DDCF] p-4 sm:flex-row">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#DED5C7] px-3"><Search size={16} className="shrink-0 text-[#81796F]" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="w-full py-2.5 text-sm outline-none" placeholder="Search order number or customer" /></label>
            <select className={`${inputClass} sm:max-w-56`} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter by order status"><option value="">All statuses</option>{["PENDING", "CONFIRMED", "CUSTOMIZATION_APPROVED", "PROCESSING", "IN_PRODUCTION", "QUALITY_CHECK", "READY_FOR_DELIVERY", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select>
          </div>
          {loading ? <LoadingNotice label="Loading orders..." /> : orders.length === 0 ? <EmptyNotice>{customOnly ? "No custom furniture requests found." : "No orders found."}</EmptyNotice> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-[#FAF8F3] text-xs text-[#81796F]"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"></th></tr></thead>
                <tbody>{orders.map((row) => (
                  <tr key={row.id} className={`border-t border-[#E5DDCF] ${row.id === selectedId ? "bg-[#FAF8F3]" : ""}`}>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#493326]">{row.orderNumber || row.id}</td>
                    <td className="px-4 py-3">{row.user?.name || "Customer"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#81796F]">{formatDate(row.createdAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatMoney(row.totalAmount)}</td>
                    <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                    <td className="px-4 py-3"><button onClick={() => loadOrderDetail(row.id)} className={secondaryButtonClass}><Eye size={15} />View</button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {!loading && <Pagination pagination={pagination} onPageChange={setPage} />}
        </Panel>

        {selectedId && <Panel title="Order details" action={<button onClick={() => { setSelectedId(null); setOrder(null); }} className="rounded-lg p-2 text-[#81796F] hover:bg-[#F1E8DA]" aria-label="Close order details"><X size={18} /></button>}>
          {detailLoading ? <LoadingNotice label="Loading order details..." /> : order && (
            <div className="max-h-[78vh] space-y-5 overflow-y-auto p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-lg font-semibold text-[#493326]">{order.orderNumber || order.id}</p><p className="mt-1 text-xs text-[#81796F]">Placed {formatDate(order.createdAt)}</p></div><StatusBadge status={order.status} /></div>
              <div className="grid gap-3 rounded-lg bg-[#FAF8F3] p-4 text-sm sm:grid-cols-2">
                <div><p className="text-xs text-[#81796F]">Customer</p><p className="mt-1 font-semibold">{order.user?.name}</p><p className="text-xs">{order.user?.email}</p><p className="text-xs">{order.user?.phone}</p></div>
                <div><p className="text-xs text-[#81796F]">Total / payment</p><p className="mt-1 font-semibold">{formatMoney(order.totalAmount)}</p><p className="text-xs">{order.paymentStatus}</p></div>
              </div>
              {order.address && <div><h3 className="mb-2 text-sm font-semibold text-[#493326]">Delivery address</h3><p className="text-sm text-[#81796F]">{[order.address.fullName, order.address.addressLine1, order.address.city, order.address.state, order.address.postalCode, order.address.country].filter(Boolean).join(", ")}</p></div>}
              <form onSubmit={saveEstimatedDeliveryDate} className="flex flex-col gap-3 rounded-lg border border-[#E5DDCF] p-4 sm:flex-row sm:items-end">
                <Field label="Estimated delivery date"><input className={inputClass} type="date" value={estimatedDeliveryDate} onChange={(event) => setEstimatedDeliveryDate(event.target.value)} /></Field>
                <button type="submit" disabled={savingDeliveryDate} className={secondaryButtonClass}>{savingDeliveryDate ? "Saving..." : "Update estimate"}</button>
              </form>
              <div><h3 className="mb-2 text-sm font-semibold text-[#493326]">Items and specifications</h3><div className="space-y-3">{order.items?.map((item) => (
                <article key={item.id} className="rounded-lg border border-[#E5DDCF] p-3">
                  <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3">{item.product?.thumbnail && <img src={item.product.thumbnail} alt="" className="h-10 w-10 rounded-md object-cover" />}<div><p className="font-semibold">{item.product?.name || item.productName || "Product"}</p><p className="text-xs text-[#81796F]">Qty {item.quantity} · {formatMoney(item.unitPrice)} each</p></div></div><p className="whitespace-nowrap text-sm font-semibold">{formatMoney(item.totalPrice)}</p></div>
                  {customOnly && <div className="mt-3"><p className="mb-1 text-xs font-semibold text-[#81796F]">Configuration</p>{renderCustomDetails(item.customizationDetails)}</div>}
                </article>
              ))}</div></div>

              {order.allowedTransitions?.length > 0 && <div className="rounded-lg border border-[#E5DDCF] p-4">
                <h3 className="mb-3 text-sm font-semibold text-[#493326]">{customOnly ? "Review request / update status" : "Update status"}</h3>
                <div className="grid gap-3 sm:grid-cols-[1fr_1.2fr]">
                  <Field label="Next status"><select className={inputClass} value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}>{order.allowedTransitions.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></Field>
                  <Field label="Status notes (optional)"><input className={inputClass} maxLength={500} value={statusNotes} onChange={(event) => setStatusNotes(event.target.value)} /></Field>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">{order.allowedTransitions.map((transition) => (
                  <button key={transition} onClick={() => changeOrderStatus(transition)} disabled={savingStatus} className={transition === "CANCELLED" ? "rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50" : primaryButtonClass}>
                    {savingStatus && nextStatus === transition ? "Updating..." : transition === "CUSTOMIZATION_APPROVED" ? <><ClipboardCheck size={15} />Approve customization</> : transition === "CANCELLED" && customOnly ? "Reject request" : transition.replaceAll("_", " ")}
                  </button>
                ))}</div>
              </div>}

              <div className="rounded-lg border border-[#E5DDCF] p-4">
                <h3 className="mb-3 text-sm font-semibold text-[#493326]">Worker assignments</h3>
                {order.workerAssignments?.length ? <div className="mb-4 space-y-2">{order.workerAssignments.map((assignment) => (
                  <div key={assignment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FAF8F3] p-3 text-sm">
                    <div className="min-w-0"><p className="font-semibold">{assignment.worker?.name || "Worker"}</p><p className="text-xs text-[#81796F]">{assignment.worker?.email} · <StatusBadge status={assignment.status} /></p><p className="mt-1 text-xs text-[#81796F]">Quality: {assignment.qualityStatus ? <StatusBadge status={assignment.qualityStatus} /> : "Not inspected"}</p>{assignment.qualityNotes && <p className="mt-1 max-w-md text-xs text-[#81796F]">{assignment.qualityNotes}</p>}{assignment.notes && <p className="mt-1 max-w-md whitespace-pre-wrap text-xs text-[#81796F]">{assignment.notes}</p>}</div>
                    {["ASSIGNED", "ACCEPTED"].includes(assignment.status) && <button onClick={() => updateAssignment(assignment.id, "IN_PROGRESS")} className={secondaryButtonClass}>Start production</button>}
                    {assignment.status === "IN_PROGRESS" && assignment.qualityStatus === "PASSED" && <button onClick={() => updateAssignment(assignment.id, "COMPLETED")} className={secondaryButtonClass}>Complete</button>}
                    {assignment.status === "IN_PROGRESS" && assignment.qualityStatus !== "PASSED" && <span className="text-xs text-amber-800">Passing inspection required to complete</span>}
                    {["ASSIGNED", "ACCEPTED", "IN_PROGRESS"].includes(assignment.status) && <button onClick={() => updateAssignment(assignment.id, "CANCELLED")} className="rounded-lg px-2 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">Cancel</button>}
                  </div>
                ))}</div> : <p className="mb-4 text-sm text-[#81796F]">No workers assigned.</p>}
                <form onSubmit={assignWorker} className="grid gap-3 sm:grid-cols-2">
                  <Field label="Active worker"><select required className={inputClass} value={workerId} onChange={(event) => setWorkerId(event.target.value)}><option value="">Select worker</option>{workers.map((worker) => <option key={worker.id} value={worker.id}>{worker.name}</option>)}</select></Field>
                  <Field label="Expected completion"><input className={inputClass} type="date" value={expectedCompletionDate} onChange={(event) => setExpectedCompletionDate(event.target.value)} /></Field>
                  <Field label="Assignment notes"><input className={inputClass} maxLength={500} value={assignmentNotes} onChange={(event) => setAssignmentNotes(event.target.value)} /></Field>
                  <div className="flex items-end"><button type="submit" disabled={savingAssignment || !workers.length} className={primaryButtonClass}><Plus size={15} />{savingAssignment ? "Assigning..." : "Assign worker"}</button></div>
                </form>
              </div>

              {!!order.statusHistory?.length && <div><h3 className="mb-2 text-sm font-semibold text-[#493326]">Status history</h3><ol className="space-y-2 border-l border-[#D8C3A5] pl-4">{order.statusHistory.map((entry) => <li key={entry.id} className="relative text-sm before:absolute before:-left-[21px] before:top-1.5 before:h-2 before:w-2 before:rounded-full before:bg-[#B58A50]"><div className="flex flex-wrap justify-between gap-2"><StatusBadge status={entry.status} /><span className="text-xs text-[#81796F]">{formatDate(entry.createdAt)} · {entry.changedBy?.name || "System"}</span></div>{entry.notes && <p className="mt-1 text-xs text-[#81796F]">{entry.notes}</p>}</li>)}</ol></div>}
            </div>
          )}
        </Panel>}
      </div>
    </AdminPage>
  );
}
