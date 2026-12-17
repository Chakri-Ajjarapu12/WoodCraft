import { useCallback, useEffect, useState } from "react";
import { ClipboardCheck, Clock3, PackageCheck, PlayCircle } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { WorkerEmpty, WorkerError, WorkerLoading, WorkerPage, WorkerPanel, WorkerStatus, workerDate, workerErrorMessage, workerOrderTitle } from "./WorkerUI";

const metrics = [
  { key: "totalAssigned", label: "Assigned orders", icon: PackageCheck },
  { key: "pending", label: "Pending acceptance", icon: Clock3 },
  { key: "inProduction", label: "In production", icon: PlayCircle },
  { key: "completed", label: "Completed", icon: ClipboardCheck },
];

export default function WorkerDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/worker/dashboard");
      setDashboard(response.data.data);
    } catch (requestError) {
      setError(workerErrorMessage(requestError, "Dashboard information could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  return (
    <WorkerPage title="Workshop dashboard" description="Your current production workload and recently updated assignments.">
      <WorkerError message={error} onRetry={loadDashboard} />
      {loading ? <WorkerPanel className="mt-6"><WorkerLoading label="Loading your dashboard..." /></WorkerPanel> : dashboard && (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map(({ key, label, icon: Icon }) => (
              <article key={key} className="rounded-xl border border-[#E5DDCF] bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3"><p className="text-sm text-[#81796F]">{label}</p><span className="grid h-9 w-9 place-items-center rounded-full bg-[#F1E8DA] text-[#493326]"><Icon size={18} /></span></div>
                <p className="mt-3 text-2xl font-bold text-[#493326]">{Number(dashboard.metrics[key] || 0).toLocaleString("en-IN")}</p>
              </article>
            ))}
          </div>
          <WorkerPanel className="mt-6" title="Recent assignments" action={<Link to="/worker/orders" className="text-sm font-semibold text-[#805b34] hover:text-[#493326]">All assignments</Link>}>
            {dashboard.recentAssignments?.length ? <div className="divide-y divide-[#E5DDCF]">
              {dashboard.recentAssignments.map((assignment) => (
                <Link key={assignment.id} to={`/worker/orders/${assignment.id}`} className="flex flex-col gap-3 px-4 py-4 hover:bg-[#FAF8F3] sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="min-w-0"><p className="text-xs text-[#81796F]">{assignment.order?.orderNumber || assignment.order?.id} · Updated {workerDate(assignment.updatedAt)}</p><h3 className="mt-1 truncate font-semibold text-[#493326]">{workerOrderTitle(assignment)}</h3><p className="mt-1 text-xs text-[#81796F]">{assignment.order?.items?.length || 0} product line(s) · {assignment.order?.address?.city || "Delivery details available"}</p></div>
                  <div className="flex items-center gap-2 self-start sm:self-center"><WorkerStatus status={assignment.status} /><WorkerStatus status={assignment.order?.status} /></div>
                </Link>
              ))}
            </div> : <WorkerEmpty>You have no assignments yet.</WorkerEmpty>}
          </WorkerPanel>
        </>
      )}
    </WorkerPage>
  );
}
