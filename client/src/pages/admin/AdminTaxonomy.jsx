import { useCallback, useEffect, useState } from "react";
import { Check, Edit3, Plus, Search, X } from "lucide-react";
import { useLocation } from "react-router-dom";
import api from "../../services/api";
import { AdminPage, EmptyNotice, ErrorNotice, Field, inputClass, LoadingNotice, Pagination, Panel, primaryButtonClass, queryString, responseError, secondaryButtonClass, StatusBadge } from "./AdminUI";

const emptyForm = { name: "", slug: "", description: "", image: "", priceMultiplier: "1", isActive: true };

export default function AdminTaxonomy() {
  const woodTypes = useLocation().pathname.endsWith("/wood-types");
  const basePath = woodTypes ? "/admin/wood-types" : "/admin/categories";
  const label = woodTypes ? "wood type" : "category";
  const title = woodTypes ? "Wood type management" : "Category management";
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`${basePath}?${queryString({ page, limit: 15, search, active })}`);
      setItems(response.data.data.items);
      setPagination(response.data.data.pagination);
    } catch (requestError) {
      setError(responseError(requestError, `${woodTypes ? "Wood types" : "Categories"} could not be loaded.`));
    } finally {
      setLoading(false);
    }
  }, [basePath, page, search, active, woodTypes]);

  useEffect(() => { loadItems(); }, [loadItems]);

  const startCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const startEdit = (item) => {
    setForm({
      name: item.name,
      slug: item.slug || "",
      description: item.description || "",
      image: item.image || "",
      priceMultiplier: String(item.priceMultiplier ?? 1),
      isActive: item.isActive,
    });
    setEditingId(item.id);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const saveItem = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        name: form.name,
        slug: form.slug,
        description: form.description,
        isActive: form.isActive,
        ...(woodTypes ? { priceMultiplier: form.priceMultiplier } : { image: form.image || null }),
      };
      if (editingId) await api.put(`${basePath}/${editingId}`, payload);
      else await api.post(basePath, payload);
      setNotice(`${woodTypes ? "Wood type" : "Category"} ${editingId ? "updated" : "created"}.`);
      setShowForm(false);
      setEditingId(null);
      await loadItems();
    } catch (requestError) {
      setError(responseError(requestError, `The ${label} could not be saved.`));
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async (item) => {
    if (!window.confirm(`Permanently delete ${item.name}? ${woodTypes ? "Existing customizations prevent deletion." : "Products that use this category prevent deletion."}`)) return;
    setError("");
    setNotice("");
    try {
      await api.delete(`${basePath}/${item.id}`);
      setNotice(`${woodTypes ? "Wood type" : "Category"} deleted.`);
      await loadItems();
    } catch (requestError) {
      setError(responseError(requestError, `The ${label} could not be deleted. Deactivate it if existing records depend on it.`));
    }
  };

  return (
    <AdminPage title={title} description={woodTypes ? "Maintain the wood options and pricing multipliers used in custom furniture." : "Manage catalog categories. Categories in use by products cannot be deleted; deactivate them instead."}>
      <ErrorNotice error={error} onRetry={loadItems} />
      {notice && <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}
      <Panel className="mt-6" title={woodTypes ? "Wood types" : "Categories"} action={<button onClick={startCreate} className={primaryButtonClass}><Plus size={16} />Add {label}</button>}>
        <div className="flex flex-col gap-3 border-b border-[#E5DDCF] p-4 sm:flex-row">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#DED5C7] px-3"><Search size={16} className="shrink-0 text-[#81796F]" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="w-full py-2.5 text-sm outline-none" placeholder={`Search ${label}s`} /></label>
          <select className={`${inputClass} sm:max-w-44`} value={active} onChange={(event) => { setActive(event.target.value); setPage(1); }} aria-label="Filter by status"><option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option></select>
        </div>
        {loading ? <LoadingNotice label={`Loading ${label}s...`} /> : items.length === 0 ? <EmptyNotice>No {label}s found.</EmptyNotice> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-[#FAF8F3] text-xs text-[#81796F]"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Slug / description</th><th className="px-4 py-3">{woodTypes ? "Price multiplier" : "Products"}</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead>
              <tbody>{items.map((item) => (
                <tr key={item.id} className="border-t border-[#E5DDCF]">
                  <td className="px-4 py-3 font-semibold text-[#493326]">{item.name}</td>
                  <td className="max-w-64 truncate px-4 py-3 text-[#81796F]">{woodTypes ? (item.description || "—") : (item.slug || "—")}</td>
                  <td className="px-4 py-3">{woodTypes ? `${item.priceMultiplier}×` : item.productCount}</td>
                  <td className="px-4 py-3"><StatusBadge status={item.isActive ? "ACTIVE" : "INACTIVE"} /></td>
                  <td className="px-4 py-3"><div className="flex gap-2"><button onClick={() => startEdit(item)} className={secondaryButtonClass}><Edit3 size={15} />Edit</button><button onClick={() => deleteItem(item)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">Delete</button></div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {!loading && <Pagination pagination={pagination} onPageChange={setPage} />}
      </Panel>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="taxonomy-form-title">
          <div className="w-full max-w-xl rounded-t-2xl bg-[#FAF8F3] p-5 shadow-2xl sm:rounded-2xl sm:p-7">
            <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#B58A50]">Catalog</p><h2 id="taxonomy-form-title" className="mt-1 text-xl font-semibold text-[#493326]">{editingId ? `Edit ${label}` : `Add ${label}`}</h2></div><button onClick={() => setShowForm(false)} className="rounded-lg p-2 hover:bg-[#F1E8DA]" aria-label="Close form"><X size={20} /></button></div>
            {error && <ErrorNotice error={error} />}
            <form onSubmit={saveItem} className="grid gap-4">
              <Field label={`${woodTypes ? "Wood type" : "Category"} name`}><input className={inputClass} required maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
              {!woodTypes && <Field label="URL slug"><input className={inputClass} maxLength={150} value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="Generated from name if blank" /></Field>}
              <Field label="Description"><textarea className={inputClass} rows={3} maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
              {woodTypes ? <Field label="Price multiplier"><input className={inputClass} type="number" min="0.0001" max="9999.9999" step="0.0001" required value={form.priceMultiplier} onChange={(event) => setForm({ ...form, priceMultiplier: event.target.value })} /></Field> : <Field label="Category image URL (optional)"><input className={inputClass} type="url" maxLength={2048} value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} /></Field>}
              <label className="flex items-center gap-2 text-sm text-[#493326]"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} className="h-4 w-4 accent-[#493326]" />Active</label>
              <div className="flex justify-end gap-2 pt-2"><button type="button" className={secondaryButtonClass} onClick={() => setShowForm(false)}>Cancel</button><button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? "Saving..." : <><Check size={16} />{editingId ? "Save changes" : `Create ${label}`}</>}</button></div>
            </form>
          </div>
        </div>
      )}
    </AdminPage>
  );
}
