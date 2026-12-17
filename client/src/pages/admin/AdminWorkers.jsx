import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Edit3, Plus, Search, X } from "lucide-react";
import api from "../../services/api";
import { AdminPage, EmptyNotice, ErrorNotice, Field, inputClass, LoadingNotice, Pagination, Panel, primaryButtonClass, queryString, responseError, secondaryButtonClass, StatusBadge } from "./AdminUI";

const blankForm = { name: "", email: "", phone: "", isActive: true };

export default function AdminWorkers() {
  const [workers, setWorkers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadWorkers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/admin/workers?${queryString({ page, limit: 15, search, active })}`);
      setWorkers(response.data.data.items);
      setPagination(response.data.data.pagination);
    } catch (requestError) {
      setError(responseError(requestError, "Workers could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, [page, search, active]);

  useEffect(() => { loadWorkers(); }, [loadWorkers]);

  const createWorker = () => {
    setForm(blankForm);
    setEditingId(null);
    setTemporaryPassword("");
    setNotice("");
    setError("");
    setShowForm(true);
  };

  const editWorker = (worker) => {
    setForm({ name: worker.name, email: worker.email, phone: worker.phone || "", isActive: worker.isActive });
    setEditingId(worker.id);
    setNotice("");
    setError("");
    setShowForm(true);
  };

  const saveWorker = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    setTemporaryPassword("");
    try {
      if (editingId) {
        await api.patch(`/admin/workers/${editingId}`, form);
        setNotice("Worker details updated.");
      } else {
        const response = await api.post("/admin/workers", { name: form.name, email: form.email, phone: form.phone });
        setTemporaryPassword(response.data.data.temporaryPassword);
        setNotice(`Account created for ${response.data.data.worker.name}. Copy the temporary password and share it securely.`);
      }
      setShowForm(false);
      setEditingId(null);
      await loadWorkers();
    } catch (requestError) {
      setError(responseError(requestError, "The worker account could not be saved."));
    } finally {
      setSaving(false);
    }
  };

  const deactivateWorker = async (worker) => {
    if (!window.confirm(`Deactivate ${worker.name}? Active assignments must be completed or cancelled first.`)) return;
    setError("");
    setNotice("");
    try {
      await api.delete(`/admin/workers/${worker.id}`);
      setNotice("Worker deactivated.");
      await loadWorkers();
    } catch (requestError) {
      setError(responseError(requestError, "The worker could not be deactivated."));
    }
  };

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setNotice("Temporary password copied.");
    } catch (copyError) {
      setError(responseError(copyError, "Could not copy password. Select and copy it manually."));
    }
  };

  return (
    <AdminPage title="Worker management" description="Create worker accounts with one-time temporary credentials and manage worker activity. Passwords are never returned after account creation.">
      <ErrorNotice error={error} onRetry={loadWorkers} />
      {notice && <div role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
        <p>{notice}</p>
        {temporaryPassword && <div className="mt-3 flex flex-wrap items-center gap-2"><code className="select-all rounded bg-white px-3 py-2 font-mono text-sm">{temporaryPassword}</code><button onClick={copyPassword} className={secondaryButtonClass}><Copy size={15} />Copy</button><button onClick={() => setTemporaryPassword("")} className="rounded-lg p-2 text-green-800 hover:bg-green-100" aria-label="Hide temporary password"><X size={17} /></button></div>}
      </div>}
      <Panel className="mt-6" title="Workshop team" action={<button onClick={createWorker} className={primaryButtonClass}><Plus size={16} />Create worker</button>}>
        <div className="flex flex-col gap-3 border-b border-[#E5DDCF] p-4 sm:flex-row">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#DED5C7] px-3"><Search size={16} className="shrink-0 text-[#81796F]" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="w-full py-2.5 text-sm outline-none" placeholder="Search name, email or phone" /></label>
          <select className={`${inputClass} sm:max-w-44`} value={active} onChange={(event) => { setActive(event.target.value); setPage(1); }} aria-label="Filter by status"><option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option></select>
        </div>
        {loading ? <LoadingNotice label="Loading workers..." /> : workers.length === 0 ? <EmptyNotice>No workers found.</EmptyNotice> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-[#FAF8F3] text-xs text-[#81796F]"><tr><th className="px-4 py-3">Worker</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Assigned jobs</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Actions</th></tr></thead>
              <tbody>{workers.map((worker) => (
                <tr key={worker.id} className="border-t border-[#E5DDCF]">
                  <td className="px-4 py-3"><p className="font-semibold text-[#493326]">{worker.name}</p><p className="text-xs text-[#81796F]">{worker.email}</p></td>
                  <td className="px-4 py-3">{worker.phone || "—"}</td>
                  <td className="px-4 py-3">{worker.assignmentCount}</td>
                  <td className="px-4 py-3"><StatusBadge status={worker.isActive ? "ACTIVE" : "INACTIVE"} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-[#81796F]">{worker.createdAt ? new Date(worker.createdAt).toLocaleDateString("en-IN") : "—"}</td>
                  <td className="px-4 py-3"><div className="flex gap-2"><button onClick={() => editWorker(worker)} className={secondaryButtonClass}><Edit3 size={15} />Edit</button>{worker.isActive && <button onClick={() => deactivateWorker(worker)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">Deactivate</button>}</div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {!loading && <Pagination pagination={pagination} onPageChange={setPage} />}
      </Panel>

      {showForm && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="worker-form-title">
        <div className="w-full max-w-xl rounded-t-2xl bg-[#FAF8F3] p-5 shadow-2xl sm:rounded-2xl sm:p-7">
          <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#B58A50]">Workshop team</p><h2 id="worker-form-title" className="mt-1 text-xl font-semibold text-[#493326]">{editingId ? "Edit worker" : "Create worker account"}</h2></div><button onClick={() => setShowForm(false)} className="rounded-lg p-2 hover:bg-[#F1E8DA]" aria-label="Close form"><X size={20} /></button></div>
          {error && <ErrorNotice error={error} />}
          <form onSubmit={saveWorker} className="grid gap-4">
            <Field label="Full name"><input className={inputClass} required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Email"><input className={inputClass} type="email" required maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
            <Field label="Phone number"><input className={inputClass} type="tel" required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+91 9876543210" /></Field>
            {editingId && <label className="flex items-center gap-2 text-sm text-[#493326]"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} className="h-4 w-4 accent-[#493326]" />Account active</label>}
            {!editingId && <p className="rounded-lg bg-[#F1E8DA] p-3 text-xs leading-5 text-[#493326]">A secure temporary password will be generated. It is shown once after account creation; share it with the worker through a secure channel.</p>}
            <div className="flex justify-end gap-2 pt-2"><button type="button" className={secondaryButtonClass} onClick={() => setShowForm(false)}>Cancel</button><button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? "Saving..." : <><Check size={16} />{editingId ? "Save changes" : "Create account"}</>}</button></div>
          </form>
        </div>
      </div>}
    </AdminPage>
  );
}
