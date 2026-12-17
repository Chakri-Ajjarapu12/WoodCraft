import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, ClipboardCheck, Hammer, MapPin, MessageSquareWarning, PackageCheck, Ruler, ShieldCheck } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import api from "../../services/api";
import { WorkerEmpty, WorkerError, WorkerLoading, WorkerPage, WorkerPanel, WorkerStatus, workerDate, workerErrorMessage, workerInputClass, workerPrimaryButton, workerSecondaryButton } from "./WorkerUI";

function specificationRows(details = {}) {
  const dimensions = details.dimensions && typeof details.dimensions === "object" ? details.dimensions : details;
  const size = ["width", "height", "depth"].some((key) => dimensions?.[key] !== undefined)
    ? `${dimensions.width ?? "—"} × ${dimensions.height ?? "—"} × ${dimensions.depth ?? "—"} ${dimensions.unit || details.unit || ""}`.trim()
    : "Not specified";
  const wood = details.woodType?.name || (typeof details.woodType === "string" ? details.woodType : details.wood) || "Not specified";
  const color = details.color || details.colour || "Not specified";
  const finish = details.finish || "Not specified";
  const values = [
    { label: "Dimensions", value: size },
    { label: "Wood type", value: wood },
    { label: "Colour", value: color },
    { label: "Finish", value: finish },
    { label: "Drawers", value: details.drawers ?? "Not specified" },
    { label: "Doors", value: details.doors ?? "Not specified" },
    { label: "Shelves", value: details.shelves ?? "Not specified" },
  ];
  return values;
}

export default function WorkerAssignmentDetail() {
  const { id } = useParams();
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [noteKind, setNoteKind] = useState("PROGRESS");
  const [note, setNote] = useState("");
  const [qualityResult, setQualityResult] = useState("");
  const [qualityNotes, setQualityNotes] = useState("");

  const loadAssignment = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/worker/assignments/${id}`);
      setAssignment(response.data.data);
    } catch (requestError) {
      setAssignment(null);
      setError(workerErrorMessage(requestError, "This assignment could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadAssignment(); }, [loadAssignment]);

  const refreshAssignment = async (result, message) => {
    setAssignment(result);
    setNotice(message);
    setError("");
  };

  const changeStatus = async (status) => {
    const prompts = {
      ACCEPTED: "Accept this production assignment?",
      IN_PROGRESS: "Start production on this order?",
      COMPLETED: "Confirm completion? This requires a passing quality inspection.",
    };
    if (!window.confirm(prompts[status])) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await api.patch(`/worker/assignments/${id}/status`, { status });
      await refreshAssignment(response.data.data, status === "ACCEPTED" ? "Assignment accepted." : status === "IN_PROGRESS" ? "Production started." : "Assignment completed.");
    } catch (requestError) {
      setError(workerErrorMessage(requestError, "The assignment status could not be changed."));
    } finally {
      setBusy(false);
    }
  };

  const submitNote = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await api.post(`/worker/assignments/${id}/notes`, { kind: noteKind, note });
      setNote("");
      await refreshAssignment(response.data.data, noteKind === "DEFECT" ? "Production problem reported and logged." : "Progress note recorded.");
    } catch (requestError) {
      setError(workerErrorMessage(requestError, "The production note could not be saved."));
    } finally {
      setBusy(false);
    }
  };

  const submitQuality = async (event) => {
    event.preventDefault();
    const previousFailure = assignment?.qualityStatus === "FAILED" && qualityResult === "PASSED";
    const prompt = qualityResult === "FAILED"
      ? "Record this quality inspection as failed? The assignment will remain in production."
      : previousFailure
        ? "Record a passing re-inspection? Include the corrective action taken."
        : "Record this quality inspection as passed?";
    if (!window.confirm(prompt)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await api.patch(`/worker/assignments/${id}/quality`, { result: qualityResult, notes: qualityNotes });
      setQualityResult("");
      setQualityNotes("");
      await refreshAssignment(response.data.data, `Quality inspection recorded: ${response.data.data.qualityStatus.toLowerCase()}.`);
    } catch (requestError) {
      setError(workerErrorMessage(requestError, "The quality inspection could not be saved."));
    } finally {
      setBusy(false);
    }
  };

  const prepareDelivery = async () => {
    if (!window.confirm("All production work is complete. Mark this order ready for delivery?")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await api.post(`/worker/assignments/${id}/ready-for-delivery`);
      await refreshAssignment(response.data.data, "Order marked ready for delivery.");
    } catch (requestError) {
      setError(workerErrorMessage(requestError, "The order cannot be prepared for delivery yet."));
    } finally {
      setBusy(false);
    }
  };

  const order = assignment?.order;

  return (
    <WorkerPage eyebrow="Production work order" title={loading ? "Loading assignment..." : order?.orderNumber || "Assignment details"} description="Review furniture specifications, delivery instructions, production notes and quality checks.">
      <div className="mt-4"><Link to="/worker/orders" className="inline-flex items-center gap-2 text-sm font-semibold text-[#805b34] hover:text-[#493326]"><ArrowLeft size={16} />Back to my assignments</Link></div>
      <WorkerError message={error} onRetry={loadAssignment} />
      {notice && <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}
      {loading ? <WorkerPanel className="mt-5"><WorkerLoading label="Loading work order..." /></WorkerPanel> : !assignment ? (
        <WorkerPanel className="mt-5"><WorkerEmpty>This assignment is unavailable or is not assigned to your account.</WorkerEmpty></WorkerPanel>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DDCF] bg-white p-4 sm:p-5">
            <div><p className="text-xs text-[#81796F]">Order reference · {order?.id}</p><p className="mt-1 text-sm text-[#493326]">Customer: <span className="font-semibold">{order?.user?.name || order?.address?.fullName || "Customer"}</span></p></div>
            <div className="flex flex-wrap gap-2"><WorkerStatus status={assignment.status} /><WorkerStatus status={order?.status} /></div>
          </div>

          <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(330px,.65fr)]">
            <div className="space-y-5">
              <WorkerPanel title="Furniture specifications">
                {order?.items?.length ? <div className="divide-y divide-[#E5DDCF]">
                  {order.items.map((item) => {
                    const details = item.customizationDetails && typeof item.customizationDetails === "object" ? item.customizationDetails : {};
                    return (
                      <article key={item.id} className="p-4 sm:p-5">
                        <div className="flex flex-col gap-4 sm:flex-row">
                          {item.product?.thumbnail && <img src={item.product.thumbnail} alt={item.productName || item.product.name} className="h-28 w-full rounded-lg bg-[#F1E8DA] object-cover sm:h-28 sm:w-36" />}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-[#81796F]">{item.product?.category?.name || "Furniture"} · Quantity {item.quantity}</p>
                            <h2 className="mt-1 text-lg font-semibold text-[#493326]">{item.productName || item.product?.name || "Furniture item"}</h2>
                            <div className="mt-4 grid gap-2 sm:grid-cols-2">
                              {specificationRows(details).map(({ label, value }) => <div key={label} className="rounded-lg bg-[#FAF8F3] p-3"><p className="text-xs text-[#81796F]">{label}</p><p className="mt-1 text-sm font-semibold text-[#493326]">{value}</p></div>)}
                            </div>
                            {Object.keys(details).length > 0 && <details className="mt-4 rounded-lg border border-[#E5DDCF] p-3"><summary className="cursor-pointer text-sm font-semibold text-[#493326]">Full customization details</summary><pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words text-xs text-[#635b52]">{JSON.stringify(details, null, 2)}</pre></details>}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div> : <WorkerEmpty>No product details were attached to this order.</WorkerEmpty>}
                {order?.customerNotes && <div className="border-t border-[#E5DDCF] bg-[#FAF8F3] p-4 sm:p-5"><h3 className="text-sm font-semibold text-[#493326]">Customer instructions</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#635b52]">{order.customerNotes}</p></div>}
              </WorkerPanel>

              <WorkerPanel title="Delivery information">
                {order?.address ? <div className="flex gap-3 p-4 sm:p-5"><MapPin className="mt-0.5 shrink-0 text-[#B58A50]" size={19} /><div className="text-sm"><p className="font-semibold text-[#493326]">{order.address.fullName}</p><p className="mt-1 text-[#635b52]">{[order.address.addressLine1, order.address.addressLine2, order.address.city, order.address.state, order.address.postalCode, order.address.country].filter(Boolean).join(", ")}</p><a className="mt-2 inline-block font-semibold text-[#805b34] underline" href={`tel:${order.address.phone}`}>{order.address.phone}</a></div></div> : <WorkerEmpty>Delivery information is not available.</WorkerEmpty>}
              </WorkerPanel>

              <WorkerPanel title="Production and order history">
                {assignment.notes && <div className="border-b border-[#E5DDCF] p-4 sm:p-5"><h3 className="mb-2 text-sm font-semibold text-[#493326]">Assignment notes</h3><p className="whitespace-pre-wrap text-sm leading-6 text-[#635b52]">{assignment.notes}</p></div>}
                {order?.statusHistory?.length ? <ol className="space-y-4 p-4 sm:p-5">{order.statusHistory.map((entry) => <li key={entry.id} className="flex gap-3"><span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#B58A50]" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><WorkerStatus status={entry.status} /><span className="text-xs text-[#81796F]">{workerDate(entry.createdAt)}</span></div>{entry.notes && <p className="mt-1.5 whitespace-pre-wrap text-sm text-[#635b52]">{entry.notes}</p>}<p className="mt-1 text-xs text-[#81796F]">{entry.changedBy?.name || "System"}{entry.changedBy?.role ? ` · ${entry.changedBy.role.toLowerCase()}` : ""}</p></div></li>)}</ol> : <WorkerEmpty>No production updates have been recorded.</WorkerEmpty>}
              </WorkerPanel>
            </div>

            <div className="space-y-5">
              <WorkerPanel title="Assignment status">
                <div className="space-y-4 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#81796F]">Assignment</span><WorkerStatus status={assignment.status} /></div>
                  <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#81796F]">Order</span><WorkerStatus status={order?.status} /></div>
                  <div className="flex items-center justify-between gap-3"><span className="text-sm text-[#81796F]">Quality inspection</span><WorkerStatus status={assignment.qualityStatus || "NOT INSPECTED"} /></div>
                  {assignment.qualityNotes && <p className="rounded-lg bg-[#FAF8F3] p-3 text-sm text-[#635b52]">{assignment.qualityNotes}</p>}
                  {assignment.status === "ASSIGNED" && <button className={`${workerPrimaryButton} w-full`} disabled={busy} onClick={() => changeStatus("ACCEPTED")}><CheckCircle2 size={17} />Accept assignment</button>}
                  {assignment.status === "ACCEPTED" && <><p className="text-xs leading-5 text-[#81796F]">Production can start after the order is confirmed or customization-approved.</p><button className={`${workerPrimaryButton} w-full`} disabled={busy} onClick={() => changeStatus("IN_PROGRESS")}><Hammer size={17} />Begin production</button></>}
                  {assignment.status === "IN_PROGRESS" && assignment.qualityStatus !== "PASSED" && <p className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">Record a passing quality inspection before completing this assignment. Failed inspections require corrective action and a passing re-inspection.</p>}
                  {assignment.status === "IN_PROGRESS" && assignment.qualityStatus === "PASSED" && <button className={`${workerPrimaryButton} w-full`} disabled={busy} onClick={() => changeStatus("COMPLETED")}><PackageCheck size={17} />Complete assignment</button>}
                  {assignment.status === "COMPLETED" && order?.status === "IN_PRODUCTION" && <><p className="text-xs leading-5 text-[#81796F]">This order moves to ready for delivery after every active worker assignment is complete.</p><button className={`${workerPrimaryButton} w-full`} disabled={busy} onClick={prepareDelivery}><PackageCheck size={17} />Prepare for delivery</button></>}
                  {order?.status === "READY_FOR_DELIVERY" && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">This order is ready for delivery.</p>}
                </div>
              </WorkerPanel>

              {assignment.status === "IN_PROGRESS" && <WorkerPanel title="Quality inspection" action={<ShieldCheck className="text-[#B58A50]" size={18} />}>
                <form onSubmit={submitQuality} className="space-y-3 p-4 sm:p-5">
                  <fieldset className="flex flex-wrap gap-3"><legend className="mb-2 text-sm font-medium text-[#493326]">Inspection result</legend><label className="flex items-center gap-2 rounded-lg border border-[#DED5C7] px-3 py-2 text-sm"><input required type="radio" name="quality" value="PASSED" checked={qualityResult === "PASSED"} onChange={(event) => setQualityResult(event.target.value)} className="accent-[#493326]" />Passed</label><label className="flex items-center gap-2 rounded-lg border border-[#DED5C7] px-3 py-2 text-sm"><input required type="radio" name="quality" value="FAILED" checked={qualityResult === "FAILED"} onChange={(event) => setQualityResult(event.target.value)} className="accent-[#493326]" />Failed</label></fieldset>
                  <label className="block text-sm font-medium text-[#493326]">Inspection notes<textarea className={`${workerInputClass} mt-1.5`} rows={4} required maxLength={1000} value={qualityNotes} onChange={(event) => setQualityNotes(event.target.value)} placeholder="Record inspection results. For a passing re-inspection, include corrective actions." /></label>
                  <button disabled={busy || !qualityResult} className={workerSecondaryButton}><ClipboardCheck size={16} />{busy ? "Saving..." : "Record inspection"}</button>
                </form>
              </WorkerPanel>}

              {["ACCEPTED", "IN_PROGRESS"].includes(assignment.status) && <WorkerPanel title="Production update">
                <form onSubmit={submitNote} className="space-y-3 p-4 sm:p-5">
                  <label className="block text-sm font-medium text-[#493326]">Update type<select className={`${workerInputClass} mt-1.5`} value={noteKind} onChange={(event) => setNoteKind(event.target.value)}><option value="PROGRESS">Progress note</option><option value="DEFECT">Report a defect / problem</option></select></label>
                  <label className="block text-sm font-medium text-[#493326]">Notes<textarea className={`${workerInputClass} mt-1.5`} rows={4} required maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder={noteKind === "DEFECT" ? "Describe the defect or production issue and where it occurred." : "Describe the production progress or materials used."} /></label>
                  <button disabled={busy} className={noteKind === "DEFECT" ? "inline-flex items-center justify-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50" : workerSecondaryButton}>{noteKind === "DEFECT" ? <MessageSquareWarning size={16} /> : <Ruler size={16} />}{busy ? "Saving..." : noteKind === "DEFECT" ? "Report problem" : "Save progress note"}</button>
                </form>
              </WorkerPanel>}
            </div>
          </div>
        </>
      )}
    </WorkerPage>
  );
}
