import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import api from "../../services/api";
import { categories as demoCategories, products as demoProducts } from "../../data/demoData";
import ProductCard from "../../components/ui/ProductCard";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import { useCart } from "../../context/CartContext";

const catalogCategories = [
  "All Products", "Beds", "Sofas", "Dining Tables", "Chairs",
  "Wardrobes", "TV Units", "Doors", "Office Furniture",
];
const woodTypes = ["Teak", "Neem", "Sheesham", "Mango Wood", "Pine"];

export default function Catalog() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || "");
  const [category, setCategory] = useState(params.get("category") || "All Products");
  const [woodType, setWoodType] = useState(params.get("woodType") || "");
  const [minPrice, setMinPrice] = useState(params.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(params.get("maxPrice") || "");
  const [availability, setAvailability] = useState(params.get("availability") || "");
  const [sort, setSort] = useState(params.get("sort") || "featured");
  const [products, setProducts] = useState(demoProducts);
  const [categories, setCategories] = useState(demoCategories);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: demoProducts.length });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const { wishlist, toggleWishlist, error: shoppingError } = useCart();
  const [wishlistMessage, setWishlistMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      setLoading(true);
      setError("");
      try {
        const query = new URLSearchParams();
        if (search.trim()) query.set("search", search.trim());
        if (category !== "All Products") query.set("category", category.toLowerCase().replaceAll(" ", "-"));
        if (woodType) query.set("woodType", woodType);
        if (minPrice) query.set("minPrice", minPrice);
        if (maxPrice) query.set("maxPrice", maxPrice);
        if (availability) query.set("availability", availability);
        if (sort !== "featured") {
          const sortMap = { low: "price_asc", high: "price_desc", newest: "newest", name: "name_asc" };
          query.set("sort", sortMap[sort] || "featured");
        }
        query.set("page", String(pagination.page));
        query.set("limit", "12");

        const [productResponse, categoryResponse, woodResponse] = await Promise.all([
          api.get(`/products?${query}`),
          api.get("/categories"),
          api.get("/wood-types"),
        ]);
        if (!active) return;

        if (productResponse.data?.data) setProducts(productResponse.data.data);
        if (categoryResponse.data?.data?.length) {
          setCategories(categoryResponse.data.data.map((item) => ({
            name: item.name,
            slug: item.slug,
            image: item.image || "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&q=85",
          })));
        }
        setPagination(productResponse.data?.pagination || { page: 1, totalPages: 1, total: productResponse.data?.data?.length || 0 });
      } catch (requestError) {
        if (!active) return;
        setError("Live catalog data is unavailable. Showing clearly identified demonstration furniture.");
        setProducts(demoProducts);
        setCategories(demoCategories);
        setPagination({ page: 1, totalPages: 1, total: demoProducts.length });
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCatalog();
    return () => { active = false; };
  }, [search, category, woodType, minPrice, maxPrice, availability, sort, pagination.page]);

  const filteredDemo = useMemo(() => {
    if (!error) return products;
    let result = demoProducts.filter((product) => {
      const matchesCategory = category === "All Products" || product.category === category;
      const matchesWood = !woodType || product.wood?.toLowerCase().includes(woodType.toLowerCase().replace(" wood", ""));
      const matchesSearch = `${product.name} ${product.category} ${product.wood}`.toLowerCase().includes(search.toLowerCase());
      const matchesMin = !minPrice || product.price >= Number(minPrice);
      const matchesMax = !maxPrice || product.price <= Number(maxPrice);
      return matchesCategory && matchesWood && matchesSearch && matchesMin && matchesMax;
    });
    if (sort === "low") result = [...result].sort((a, b) => a.price - b.price);
    if (sort === "high") result = [...result].sort((a, b) => b.price - a.price);
    if (sort === "name") result = [...result].sort((a, b) => a.name.localeCompare(b.name));
    return result;
  }, [error, products, category, woodType, minPrice, maxPrice, search, sort]);

  const updateCategory = (value) => {
    setCategory(value);
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const clearFilters = () => {
    setSearch("");
    setCategory("All Products");
    setWoodType("");
    setMinPrice("");
    setMaxPrice("");
    setAvailability("");
    setSort("featured");
    setParams({});
  };

  const handleWishlist = async (product) => {
    setWishlistMessage("");
    try {
      const saved = await toggleWishlist(product);
      setWishlistMessage(saved ? "Product saved to your wishlist." : "Product removed from your wishlist.");
    } catch {
      setWishlistMessage("");
    }
  };

  const visibleProducts = error ? filteredDemo : products;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B58A50]">The collection</p>
      <h1 className="mt-2 text-4xl font-semibold text-[#493326] md:text-5xl">Explore Our Furniture Collection</h1>
      <p className="mt-4 max-w-2xl leading-7 text-[#81796F]">
        Discover handcrafted wooden furniture shaped in enduring materials for thoughtful everyday living.
      </p>

      {error && (
        <div role="status" className="mt-5 rounded-xl border border-[#D8C3A5] bg-[#F2EAD9] px-4 py-3 text-sm text-[#493326]">
          {error}
        </div>
      )}
      {shoppingError && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{shoppingError}</p>}
      {wishlistMessage && <p role="status" className="mt-4 rounded-lg bg-[#F2EAD9] px-4 py-3 text-sm text-[#493326]">{wishlistMessage}</p>}

      <div className="mt-8 flex flex-col gap-3 border-y border-[#E7DFCf] py-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-1 items-center rounded-full border border-[#DED5C7] bg-white px-4 py-3 md:max-w-md">
          <Search size={18} className="text-[#81796F]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full px-3 text-sm outline-none"
            placeholder="Search by name, category or wood"
            aria-label="Search furniture"
          />
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={() => setFilterOpen(true)} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[#DED5C7] bg-white px-4 py-3 text-sm font-semibold lg:hidden">
            <SlidersHorizontal size={16} /> Filters
          </button>
          <select value={sort} onChange={(event) => setSort(event.target.value)} className="flex-1 rounded-full border border-[#DED5C7] bg-white px-4 py-3 text-sm outline-none">
            <option value="featured">Featured</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
            <option value="newest">Newest</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>
      </div>

      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        {catalogCategories.map((item) => (
          <button key={item} type="button" onClick={() => updateCategory(item)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${category === item ? "bg-[#493326] text-white" : "border border-[#DED5C7] bg-white text-[#493326]"}`}>
            {item}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside className="hidden h-fit rounded-2xl border border-[#E7DFCf] bg-white p-5 lg:block">
          <ProductFilters
            category={category}
            woodType={woodType}
            minPrice={minPrice}
            maxPrice={maxPrice}
            availability={availability}
            categories={catalogCategories}
            woodTypes={woodTypes}
            updateCategory={updateCategory}
            setWoodType={setWoodType}
            setMinPrice={setMinPrice}
            setMaxPrice={setMaxPrice}
            setAvailability={setAvailability}
            clearFilters={clearFilters}
          />
        </aside>
        <section>
          <p className="mb-5 text-sm text-[#81796F]">{pagination.total || visibleProducts.length} pieces</p>
          {loading ? (
            <LoadingState label="Loading furniture..." />
          ) : visibleProducts.length ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={{
                      ...product,
                      price: Number(product.price || product.basePrice || 0),
                      category: product.categoryName || product.category?.name || product.category,
                      wood: product.woodType || product.wood,
                      image: product.thumbnail || product.image,
                    }}
                    wished={wishlist.some((item) => item.product.id === product.id)}
                    onWishlist={handleWishlist}
                  />
                ))}
              </div>
              {pagination.totalPages > 1 && (
                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={(page) => setPagination((current) => ({ ...current, page }))}
                />
              )}
            </>
          ) : (
            <EmptyState title="No furniture found" description="Try a broader search or remove a filter." action={<button type="button" onClick={clearFilters} className="mt-5 rounded-full bg-[#493326] px-5 py-2.5 text-sm font-bold text-white">Clear filters</button>} />
          )}
        </section>
      </div>

      {filterOpen && (
        <div className="fixed inset-0 z-50 bg-black/30 lg:hidden" role="dialog" aria-modal="true" aria-label="Catalog filters">
          <aside className="ml-auto h-full w-[min(360px,90vw)] overflow-y-auto bg-[#FAF8F3] p-5">
            <div className="flex items-center justify-between"><h2 className="font-semibold text-[#493326]">Filters</h2><button type="button" onClick={() => setFilterOpen(false)} aria-label="Close filters"><X /></button></div>
            <div className="mt-6">
              <ProductFilters
                category={category}
                woodType={woodType}
                minPrice={minPrice}
                maxPrice={maxPrice}
                availability={availability}
                categories={catalogCategories}
                woodTypes={woodTypes}
                updateCategory={updateCategory}
                setWoodType={setWoodType}
                setMinPrice={setMinPrice}
                setMaxPrice={setMaxPrice}
                setAvailability={setAvailability}
                clearFilters={clearFilters}
              />
            </div>
            <button type="button" onClick={() => setFilterOpen(false)} className="mt-6 w-full rounded-full bg-[#493326] px-5 py-3 text-sm font-bold text-white">View results</button>
          </aside>
        </div>
      )}
    </div>
  );
}

function ProductFilters({ category, woodType, minPrice, maxPrice, availability, categories, woodTypes, updateCategory, setWoodType, setMinPrice, setMaxPrice, setAvailability, clearFilters }) {
  return (
    <div>
      <div className="flex items-center gap-2 font-semibold text-[#493326]"><SlidersHorizontal size={17} /> Filters</div>
      <div className="mt-6">
        <p className="text-sm font-semibold">Category</p>
        <div className="mt-3 space-y-1">{categories.map((item) => <button key={item} type="button" onClick={() => updateCategory(item)} className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${category === item ? "bg-[#493326] text-white" : "text-[#81796F] hover:bg-[#FAF8F3]"}`}>{item}</button>)}</div>
      </div>
      <div className="mt-6">
        <label className="text-sm font-semibold">Wood type<select value={woodType} onChange={(event) => setWoodType(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DED5C7] px-3 py-2.5 text-sm font-normal outline-none"><option value="">All woods</option>{woodTypes.map((wood) => <option key={wood}>{wood}</option>)}</select></label>
      </div>
      <div className="mt-6">
        <p className="text-sm font-semibold">Price range</p>
        <div className="mt-3 grid grid-cols-2 gap-2"><input type="number" min="0" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} className="w-full rounded-lg border border-[#DED5C7] px-3 py-2.5 text-sm outline-none" placeholder="Minimum" /><input type="number" min="0" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} className="w-full rounded-lg border border-[#DED5C7] px-3 py-2.5 text-sm outline-none" placeholder="Maximum" /></div>
      </div>
      <label className="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" checked={availability === "in_stock"} onChange={(event) => setAvailability(event.target.checked ? "in_stock" : "")} className="accent-[#493326]" /> In stock only</label>
      <button type="button" onClick={clearFilters} className="mt-6 w-full rounded-full border border-[#493326] px-4 py-2.5 text-sm font-bold text-[#493326]">Clear filters</button>
    </div>
  );
}

function Pagination({ page, totalPages, onPageChange }) {
  return (
    <nav className="mt-8 flex justify-center gap-2" aria-label="Catalog pagination">
      {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
        <button key={number} type="button" onClick={() => onPageChange(number)} className={`h-10 w-10 rounded-full text-sm font-bold ${number === page ? "bg-[#493326] text-white" : "border border-[#DED5C7] bg-white text-[#493326]"}`} aria-current={number === page ? "page" : undefined}>{number}</button>
      ))}
    </nav>
  );
}
