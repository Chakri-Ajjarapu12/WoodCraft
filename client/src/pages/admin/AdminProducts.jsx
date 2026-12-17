import { useCallback, useEffect, useState } from "react";
import { Check, Edit3, Plus, Search, X } from "lucide-react";
import api from "../../services/api";
import { AdminPage, EmptyNotice, ErrorNotice, Field, inputClass, LoadingNotice, Pagination, Panel, primaryButtonClass, queryString, responseError, secondaryButtonClass, StatusBadge } from "./AdminUI";

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  basePrice: "",
  stock: "0",
  thumbnail: "",
  categoryId: "",
  isCustomizable: false,
  isActive: true,
  imageUrls: "",
};

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [productResponse, categoryResponse] = await Promise.all([
        api.get(`/admin/products?${queryString({ page, limit: 12, search, active, categoryId })}`),
        api.get(`/admin/categories?${queryString({ page: 1, limit: 100, active: true })}`),
      ]);
      setProducts(productResponse.data.data.items);
      setPagination(productResponse.data.data.pagination);
      setCategories(categoryResponse.data.data.items);
    } catch (requestError) {
      setError(responseError(requestError, "Products could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, [page, search, active, categoryId]);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const openNewForm = () => {
    setEditingId(null);
    setForm({ ...emptyForm, categoryId: categories[0]?.id || "" });
    setShowForm(true);
    setNotice("");
  };

  const editProduct = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      slug: product.slug,
      description: product.description,
      basePrice: String(product.basePrice),
      stock: String(product.stock),
      thumbnail: product.thumbnail,
      categoryId: product.categoryId,
      isCustomizable: product.isCustomizable,
      isActive: product.isActive,
      imageUrls: (product.images || []).map((image) => image.imageUrl).join("\n"),
    });
    setShowForm(true);
    setNotice("");
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const images = form.imageUrls.split(/\r?\n/).map((value) => value.trim()).filter(Boolean).map((imageUrl, index) => ({ imageUrl, displayOrder: index }));
      const payload = {
        name: form.name,
        slug: form.slug,
        description: form.description,
        basePrice: form.basePrice,
        stock: form.stock,
        thumbnail: form.thumbnail,
        categoryId: form.categoryId,
        isCustomizable: form.isCustomizable,
        isActive: form.isActive,
        images,
      };
      if (editingId) await api.put(`/admin/products/${editingId}`, payload);
      else await api.post("/admin/products", payload);
      setNotice(editingId ? "Product updated." : "Product created.");
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadProducts();
    } catch (requestError) {
      setError(responseError(requestError, "The product could not be saved."));
    } finally {
      setSaving(false);
    }
  };

  const deactivateProduct = async (product) => {
    if (!window.confirm(`Deactivate ${product.name}? It will no longer be available for purchase.`)) return;
    setError("");
    setNotice("");
    try {
      await api.delete(`/admin/products/${product.id}`);
      setNotice("Product deactivated.");
      await loadProducts();
    } catch (requestError) {
      setError(responseError(requestError, "The product could not be deactivated."));
    }
  };

  return (
    <AdminPage title="Product management" description="Create and maintain product details, pricing, categories, stock and images.">
      <ErrorNotice error={error} onRetry={loadProducts} />
      {notice && <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}

      <Panel className="mt-6" title="Product catalog" action={<button onClick={openNewForm} className={primaryButtonClass}><Plus size={16} />Add product</button>}>
        <div className="flex flex-col gap-3 border-b border-[#E5DDCF] p-4 md:flex-row">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#DED5C7] px-3"><Search size={16} className="shrink-0 text-[#81796F]" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="w-full py-2.5 text-sm outline-none" placeholder="Search products" /></label>
          <select className={`${inputClass} md:max-w-52`} value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setPage(1); }} aria-label="Filter by category"><option value="">All categories</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
          <select className={`${inputClass} md:max-w-44`} value={active} onChange={(event) => { setActive(event.target.value); setPage(1); }} aria-label="Filter by status"><option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option></select>
        </div>
        {loading ? <LoadingNotice label="Loading products..." /> : products.length === 0 ? <EmptyNotice>No products match these filters.</EmptyNotice> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#FAF8F3] text-xs text-[#81796F]"><tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id} className="border-t border-[#E5DDCF]">
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><img src={product.thumbnail} alt="" className="h-12 w-12 rounded-lg bg-[#F1E8DA] object-cover" /><div className="min-w-0"><p className="max-w-56 truncate font-semibold text-[#493326]">{product.name}</p><p className="max-w-56 truncate text-xs text-[#81796F]">{product.slug}</p></div></div></td>
                    <td className="px-4 py-3">{product.category?.name || "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3">₹{Number(product.basePrice).toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3">{product.stock}</td>
                    <td className="px-4 py-3"><StatusBadge status={product.isActive ? "ACTIVE" : "INACTIVE"} /></td>
                    <td className="px-4 py-3"><div className="flex items-center gap-2"><button onClick={() => editProduct(product)} className={secondaryButtonClass} aria-label={`Edit ${product.name}`}><Edit3 size={15} />Edit</button>{product.isActive && <button onClick={() => deactivateProduct(product)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">Deactivate</button>}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && <Pagination pagination={pagination} onPageChange={setPage} />}
      </Panel>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
          <div className="max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl bg-[#FAF8F3] p-5 shadow-2xl sm:rounded-2xl sm:p-7">
            <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#B58A50]">Catalog</p><h2 id="product-form-title" className="mt-1 text-xl font-semibold text-[#493326]">{editingId ? "Edit product" : "Add product"}</h2></div><button onClick={() => setShowForm(false)} className="rounded-lg p-2 hover:bg-[#F1E8DA]" aria-label="Close form"><X size={20} /></button></div>
            {error && <ErrorNotice error={error} />}
            <form onSubmit={saveProduct} className="grid gap-4 sm:grid-cols-2">
              <Field label="Product name"><input className={inputClass} required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
              <Field label="URL slug"><input className={inputClass} maxLength={150} value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="Generated from name if blank" /></Field>
              <Field label="Category"><select required className={inputClass} value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></Field>
              <Field label="Price (INR)"><input className={inputClass} type="number" min="0.01" step="0.01" required value={form.basePrice} onChange={(event) => setForm({ ...form, basePrice: event.target.value })} /></Field>
              <Field label="Stock quantity"><input className={inputClass} type="number" min="0" step="1" required value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} /></Field>
              <Field label="Thumbnail image URL"><input className={inputClass} type="url" required maxLength={2048} value={form.thumbnail} onChange={(event) => setForm({ ...form, thumbnail: event.target.value })} /></Field>
              <Field label="Description" className="sm:col-span-2"><textarea className={inputClass} rows={3} required maxLength={5000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
              <Field label="Additional image URLs (one per line)" className="sm:col-span-2"><textarea className={inputClass} rows={3} value={form.imageUrls} onChange={(event) => setForm({ ...form, imageUrls: event.target.value })} placeholder="https://... (up to 10)" /></Field>
              <label className="flex items-center gap-2 text-sm text-[#493326] sm:col-span-2"><input type="checkbox" checked={form.isCustomizable} onChange={(event) => setForm({ ...form, isCustomizable: event.target.checked })} className="h-4 w-4 accent-[#493326]" />Custom furniture can be configured from this product</label>
              <label className="flex items-center gap-2 text-sm text-[#493326] sm:col-span-2"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} className="h-4 w-4 accent-[#493326]" />Product active and available to customers</label>
              <div className="flex justify-end gap-2 pt-2 sm:col-span-2"><button type="button" className={secondaryButtonClass} onClick={() => setShowForm(false)}>Cancel</button><button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? "Saving..." : <><Check size={16} />{editingId ? "Save changes" : "Create product"}</>}</button></div>
            </form>
          </div>
        </div>
      )}
    </AdminPage>
  );
}
