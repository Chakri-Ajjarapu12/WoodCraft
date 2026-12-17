import { AlertCircle, ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";

export const workerInputClass = "w-full rounded-lg border border-[#DED5C7] bg-white px-3 py-2.5 text-sm text-[#292521] outline-none focus:border-[#B58A50] focus:ring-2 focus:ring-[#B58A50]/15";
export const workerPrimaryButton = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#493326] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#60432f] disabled:cursor-not-allowed disabled:opacity-50";
export const workerSecondaryButton = "inline-flex items-center justify-center gap-2 rounded-lg border border-[#DED5C7] bg-white px-4 py-2.5 text-sm font-semibold text-[#493326] hover:bg-[#FAF8F3] disabled:cursor-not-allowed disabled:opacity-50";

export function WorkerPage({ eyebrow = "Workshop", title, description, children }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#B58A50]">{eyebrow}</p>
      <h1 className="mt-1 text-2xl font-semibold text-[#493326] sm:text-3xl">{title}</h1>
      {description && <p className="mt-2 max-w-3xl text-sm text-[#81796F]">{description}</p>}
      {children}
    </div>
  );
}

export function WorkerPanel({ title, action, children, className = "" }) {
  return (
    <section className={`overflow-hidden rounded-xl border border-[#E5DDCF] bg-white ${className}`}>
      {(title || action) && <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DDCF] px-4 py-4 sm:px-5">{title && <h2 className="font-semibold text-[#493326]">{title}</h2>}{action}</div>}
      {children}
    </section>
  );
}

export function WorkerLoading({ label = "Loading..." }) {
  return <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#81796F]"><LoaderCircle size={18} className="animate-spin" />{label}</div>;
}

export function WorkerError({ message, onRetry }) {
  if (!message) return null;
  return <div role="alert" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><span className="flex items-center gap-2"><AlertCircle size={17} />{message}</span>{onRetry && <button className="font-semibold underline" onClick={onRetry}>Try again</button>}</div>;
}

export function WorkerEmpty({ children = "No assignments found." }) {
  return <div className="px-5 py-12 text-center text-sm text-[#81796F]">{children}</div>;
}

export function WorkerPagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#E5DDCF] px-4 py-3 text-sm text-[#81796F] sm:px-5">
      <span>Page {pagination.page} of {pagination.totalPages} · {pagination.total} assignments</span>
      <div className="flex gap-2">
        <button className={workerSecondaryButton} disabled={pagination.page <= 1} onClick={() => onPageChange(pagination.page - 1)} aria-label="Previous page"><ChevronLeft size={17} /></button>
        <button className={workerSecondaryButton} disabled={pagination.page >= pagination.totalPages} onClick={() => onPageChange(pagination.page + 1)} aria-label="Next page"><ChevronRight size={17} /></button>
      </div>
    </div>
  );
}

const statusColors = {
  ASSIGNED: "bg-amber-50 text-amber-800",
  ACCEPTED: "bg-blue-50 text-blue-800",
  IN_PROGRESS: "bg-[#F1E8DA] text-[#493326]",
  COMPLETED: "bg-green-50 text-green-800",
  CANCELLED: "bg-red-50 text-red-800",
  PASSED: "bg-green-50 text-green-800",
  FAILED: "bg-red-50 text-red-800",
  READY_FOR_DELIVERY: "bg-green-50 text-green-800",
};

export function WorkerStatus({ status }) {
  const label = String(status || "UNKNOWN").replaceAll("_", " ");
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${statusColors[status] || "bg-[#FAF8F3] text-[#493326]"}`}>{label}</span>;
}

export function workerDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function workerQuery(values) {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  });
  return params.toString();
}

export function workerErrorMessage(error, fallback = "The request could not be completed.") {
  return error?.response?.data?.message || error?.message || fallback;
}

export function workerOrderTitle(assignment) {
  return assignment?.order?.items?.map((item) => item.productName || item.product?.name).filter(Boolean).join(", ") || "Furniture production";
}
