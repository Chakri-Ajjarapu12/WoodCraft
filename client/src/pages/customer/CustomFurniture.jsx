import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronRight, RotateCcw } from "lucide-react";
import api from "../../services/api";
import SafeImage from "../../components/common/SafeImage";
import LoadingState from "../../components/common/LoadingState";
import EmptyState from "../../components/common/EmptyState";
import PriceDisplay from "../../components/common/PriceDisplay";
import DimensionInput from "../../components/ui/DimensionInput";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import {
  DIMENSION_LIMITS,
  calculateIndicativePrice,
  convertDimensionsToCentimetres,
  convertDimensionsToUnit,
  validateCustomization,
} from "../../utils/customFurniturePricing";

const COLORS = [
  { name: "Natural", value: "#C6A98C" },
  { name: "Walnut", value: "#493326" },
  { name: "Dark Brown", value: "#2D211B" },
  { name: "Honey", value: "#D7A969" },
];
const FINISHES = ["Matte", "Glossy", "Natural Finish"];

export default function CustomFurniture() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [woodTypes, setWoodTypes] = useState([]);
  const [selectedId, setSelectedId] = useState(id || "");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [unit, setUnit] = useState("cm");
  const [dimensions, setDimensions] = useState({ width: "160", height: "180", depth: "45" });
  const [woodTypeId, setWoodTypeId] = useState("");
  const [color, setColor] = useState("Natural");
  const [finish, setFinish] = useState("Matte");
  const [drawers, setDrawers] = useState(0);
  const [doors, setDoors] = useState(0);
  const [shelves, setShelves] = useState(0);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [cartError, setCartError] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadBuilder() {
      setLoading(true);
      setError("");
      try {
        const requests = [
          api.get("/products?limit=100"),
          api.get("/wood-types"),
        ];
        if (id) requests.push(api.get(`/products/${id}`));

        const responses = await Promise.all(requests);
        if (!active) return;

        const productList = responses[0].data.data || [];
        setProducts(productList);
        setWoodTypes(responses[1].data.data || []);
        setWoodTypeId((responses[1].data.data || [])[0]?.id || "");

        if (id && responses[2]) {
          setSelectedProduct(responses[2].data.data);
          setSelectedId(responses[2].data.data.id);
        } else if (productList.length) {
          setSelectedId(productList[0].id);
          setSelectedProduct(productList[0]);
        }
      } catch (requestError) {
        if (active) {
          setError(requestError?.response?.data?.message || "Furniture customization data could not be loaded.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBuilder();
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!selectedId || !products.length) return;
    if (selectedProduct?.id === selectedId) return;
    const product = products.find((item) => item.id === selectedId);
    if (product) setSelectedProduct(product);
  }, [selectedId, products, selectedProduct]);

  const selectedWood = woodTypes.find((wood) => wood.id === woodTypeId) || null;
  const basePrice = Number(selectedProduct?.basePrice || selectedProduct?.price || 0);

  const breakdown = useMemo(
    () => calculateIndicativePrice({
      basePrice,
      woodType: selectedWood,
      dimensions: {
        width: Number(dimensions.width) || 0,
        height: Number(dimensions.height) || 0,
        depth: Number(dimensions.depth) || 0,
      },
      unit,
    }),
    [basePrice, selectedWood, dimensions, unit],
  );

  const validationErrors = validateCustomization({
    dimensions,
    unit,
    drawers,
    doors,
    shelves,
    notes,
  });

  const changeUnit = (nextUnit) => {
    if (nextUnit === unit) return;
    const centimetres = convertDimensionsToCentimetres(
      {
        width: Number(dimensions.width) || 0,
        height: Number(dimensions.height) || 0,
        depth: Number(dimensions.depth) || 0,
      },
      unit,
    );
    setDimensions(convertDimensionsToUnit(centimetres, nextUnit));
    setUnit(nextUnit);
  };

  const changeDimension = (name, value) => {
    setDimensions((current) => ({ ...current, [name]: value }));
  };

  const resetCustomization = () => {
    setUnit("cm");
    setDimensions({ width: "160", height: "180", depth: "45" });
    setWoodTypeId(woodTypes[0]?.id || "");
    setColor("Natural");
    setFinish("Matte");
    setDrawers(0);
    setDoors(0);
    setShelves(0);
    setNotes("");
    setSubmitted(false);
  };

  const continueToCart = async () => {
    setSubmitted(true);
    if (Object.keys(validationErrors).length || !selectedProduct) return;
    setCartError("");
    if (!user || user.role !== "CUSTOMER") {
      setCartError("Sign in with a customer account to save this configuration to your cart.");
      return;
    }

    const configuration = {
      productId: selectedProduct.id,
      model: selectedProduct.name,
      dimensions: {
        width: Number(dimensions.width),
        height: Number(dimensions.height),
        depth: Number(dimensions.depth),
        unit,
        widthInCm: convertDimensionsToCentimetres({
          width: Number(dimensions.width),
          height: Number(dimensions.height),
          depth: Number(dimensions.depth),
        }, unit).width,
        heightInCm: convertDimensionsToCentimetres({
          width: Number(dimensions.width),
          height: Number(dimensions.height),
          depth: Number(dimensions.depth),
        }, unit).height,
        depthInCm: convertDimensionsToCentimetres({
          width: Number(dimensions.width),
          height: Number(dimensions.height),
          depth: Number(dimensions.depth),
        }, unit).depth,
      },
      woodType: selectedWood ? { id: selectedWood.id, name: selectedWood.name, priceMultiplier: selectedWood.priceMultiplier } : null,
      wood: selectedWood?.name || "Not selected",
      color,
      finish,
      drawers: Number(drawers),
      doors: Number(doors),
      shelves: Number(shelves),
      notes: notes.trim(),
      estimatedPrice: breakdown.total,
      persisted: false,
    };

    setAdding(true);
    try {
      await addItem(
        {
          ...selectedProduct,
          id: selectedProduct.id,
          name: selectedProduct.name,
          price: basePrice,
          image: selectedProduct.thumbnail || selectedProduct.images?.[0]?.imageUrl,
        },
        1,
        configuration,
      );
      navigate("/cart");
    } catch (requestError) {
      setCartError(requestError.response?.data?.message || "This configuration could not be added to your cart.");
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <LoadingState label="Loading customization options..." />;

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-16">
        <EmptyState
          title="Customization unavailable"
          description={error}
          action={<button type="button" onClick={() => window.location.reload()} className="mt-5 rounded-full bg-[#493326] px-5 py-2.5 text-sm font-bold text-white">Try again</button>}
        />
      </div>
    );
  }

  if (!products.length) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-16">
        <EmptyState title="No furniture products available" description="Add active products to the catalogue before starting a custom design." />
      </div>
    );
  }

  const limits = DIMENSION_LIMITS[unit];
  const image = selectedProduct?.thumbnail || selectedProduct?.images?.[0]?.imageUrl;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B58A50]">Furniture configurator</p>
      <h1 className="mt-2 text-4xl font-semibold text-[#493326]">Create your piece</h1>
      <p className="mt-3 text-sm text-[#81796F]">
        Your selected configuration will be saved with the product in your customer cart. The final price is calculated from product and configuration data by the server.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_390px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#E7DFCf] bg-white p-5 md:p-6">
            <h2 className="font-semibold text-[#493326]">1. Select furniture</h2>
            <label htmlFor="furniture-model" className="mt-5 block text-sm font-semibold">Furniture model
              <select
                id="furniture-model"
                value={selectedId}
                onChange={(event) => setSelectedId(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[#DED5C7] px-3 py-3 font-normal outline-none focus:border-[#493326]"
              >
                {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
            </label>
            {selectedProduct && (
              <div className="mt-5 flex items-center gap-4 rounded-xl bg-[#FAF8F3] p-3">
                <SafeImage src={image} alt={selectedProduct.name} className="h-20 w-24 rounded-lg object-cover" />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#493326]">{selectedProduct.name}</p>
                  <p className="mt-1 text-sm text-[#81796F]">Base price: <PriceDisplay value={basePrice} /></p>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#E7DFCf] bg-white p-5 md:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-semibold text-[#493326]">2. Dimensions</h2>
              <label htmlFor="measurement-unit" className="text-sm font-semibold">Measurement unit
                <select id="measurement-unit" value={unit} onChange={(event) => changeUnit(event.target.value)} className="ml-2 rounded-lg border border-[#DED5C7] px-3 py-2 font-normal outline-none">
                  <option value="cm">cm</option>
                  <option value="inch">inch</option>
                </select>
              </label>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <DimensionInput label="Width" name="width" value={dimensions.width} unit={unit} limits={limits.width} error={submitted ? validationErrors.width : undefined} onChange={changeDimension} />
              <DimensionInput label="Height" name="height" value={dimensions.height} unit={unit} limits={limits.height} error={submitted ? validationErrors.height : undefined} onChange={changeDimension} />
              <DimensionInput label="Depth" name="depth" value={dimensions.depth} unit={unit} limits={limits.depth} error={submitted ? validationErrors.depth : undefined} onChange={changeDimension} />
            </div>
          </section>

          <section className="rounded-2xl border border-[#E7DFCf] bg-white p-5 md:p-6">
            <h2 className="font-semibold text-[#493326]">3. Wood</h2>
            {woodTypes.length ? (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {woodTypes.map((wood) => (
                  <button
                    key={wood.id}
                    type="button"
                    onClick={() => setWoodTypeId(wood.id)}
                    className={`relative rounded-xl border p-4 text-left ${woodTypeId === wood.id ? "border-[#493326] bg-[#FAF8F3] ring-1 ring-[#493326]" : "border-[#E7DFCf] hover:border-[#B58A50]"}`}
                    aria-pressed={woodTypeId === wood.id}
                  >
                    <span className="font-semibold text-[#493326]">{wood.name}</span>
                    {wood.description && <span className="mt-2 block text-sm leading-6 text-[#81796F]">{wood.description}</span>}
                    {wood.priceMultiplier && <span className="mt-2 block text-xs text-[#81796F]">Database price factor: {wood.priceMultiplier}</span>}
                    {woodTypeId === wood.id && <span className="absolute right-3 top-3 h-3 w-3 rounded-full bg-[#493326]" />}
                  </button>
                ))}
              </div>
            ) : <p className="mt-4 text-sm text-[#81796F]">No active wood types are available.</p>}
          </section>

          <section className="rounded-2xl border border-[#E7DFCf] bg-white p-5 md:p-6">
            <h2 className="font-semibold text-[#493326]">4. Colour and finish</h2>
            <div className="mt-5 grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-sm font-semibold">Colour</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {COLORS.map((option) => (
                    <button key={option.name} type="button" title={option.name} onClick={() => setColor(option.name)} className={`h-10 w-10 rounded-full border-4 border-white shadow ${color === option.name ? "ring-2 ring-[#493326]" : ""}`} style={{ background: option.value }} aria-label={`Select ${option.name}`} aria-pressed={color === option.name} />
                  ))}
                </div>
              </div>
              <label htmlFor="finish" className="text-sm font-semibold">Finish
                <select id="finish" value={finish} onChange={(event) => setFinish(event.target.value)} className="mt-2 w-full rounded-xl border border-[#DED5C7] px-3 py-3 font-normal outline-none">
                  {FINISHES.map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E7DFCf] bg-white p-5 md:p-6">
            <h2 className="font-semibold text-[#493326]">5. Additional options</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {[
                ["Drawers", "drawers", drawers, setDrawers, 12],
                ["Doors", "doors", doors, setDoors, 12],
                ["Shelves", "shelves", shelves, setShelves, 20],
              ].map(([label, key, value, setter, maximum]) => (
                <label key={label} className="text-sm font-semibold">{label}
                  <input type="number" min="0" max={maximum} step="1" value={value} onChange={(event) => setter(event.target.value)} className={`mt-2 w-full rounded-xl border px-3 py-3 font-normal outline-none ${submitted && validationErrors[key] ? "border-red-500" : "border-[#DED5C7]"}`} />
                  {submitted && validationErrors[key] && <span className="mt-1 block text-xs font-normal text-red-600">{validationErrors[key]}</span>}
                </label>
              ))}
            </div>
            <label htmlFor="special-requirements" className="mt-5 block text-sm font-semibold">Special requirements
              <textarea id="special-requirements" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength="500" rows="4" className={`mt-2 w-full resize-none rounded-xl border px-3 py-3 font-normal outline-none ${submitted && validationErrors.notes ? "border-red-500" : "border-[#DED5C7]"}`} placeholder="Compartments, edge details, delivery or installation requirements..." />
              <span className="mt-1 block text-xs font-normal text-[#81796F]">{notes.length}/500 characters</span>
              {submitted && validationErrors.notes && <span className="mt-1 block text-xs font-normal text-red-600">{validationErrors.notes}</span>}
            </label>
          </section>
        </div>

        <aside className="h-fit overflow-hidden rounded-2xl border border-[#E7DFCf] bg-white lg:sticky lg:top-24">
          <div className="relative aspect-[4/3] overflow-hidden bg-[#E9E1D2]">
            <SafeImage src={image} alt={selectedProduct?.name || "Selected furniture"} className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#493326]/85 to-transparent p-5 pt-16 text-white">
              <p className="text-xs uppercase tracking-[0.16em] text-[#D8C3A5]">Visual preview</p>
              <p className="mt-1 font-semibold">{selectedProduct?.name}</p>
            </div>
          </div>
          <div className="p-5 md:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-[#493326]">Configuration summary</h2>
              <button type="button" onClick={resetCustomization} className="grid h-9 w-9 place-items-center rounded-full text-[#81796F] hover:bg-[#FAF8F3]" aria-label="Reset customization"><RotateCcw size={16} /></button>
            </div>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-[#81796F]">Furniture</dt><dd className="max-w-48 text-right font-semibold">{selectedProduct?.name}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-[#81796F]">Dimensions</dt><dd className="text-right font-semibold">{dimensions.width || "-"} × {dimensions.height || "-"} × {dimensions.depth || "-"} {unit}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-[#81796F]">Wood</dt><dd className="font-semibold">{selectedWood?.name || "Not selected"}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-[#81796F]">Colour</dt><dd className="font-semibold">{color}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-[#81796F]">Finish</dt><dd className="font-semibold">{finish}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-[#81796F]">Drawers / Doors / Shelves</dt><dd className="font-semibold">{drawers} / {doors} / {shelves}</dd></div>
              {notes.trim() && <div className="flex justify-between gap-4"><dt className="text-[#81796F]">Notes</dt><dd className="max-w-48 text-right font-medium">{notes}</dd></div>}
            </dl>

            <div className="mt-6 border-t border-[#E7DFCf] pt-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B58A50]">Estimated price</p>
              <PriceDisplay value={breakdown.total} className="mt-1 block text-2xl font-bold text-[#493326]" />
              <div className="mt-4 space-y-2 border-t border-[#E7DFCf] pt-4 text-xs text-[#81796F]">
                <div className="flex justify-between gap-4"><span>Product base price</span><span><PriceDisplay value={breakdown.basePrice} /></span></div>
                <div className="flex justify-between gap-4"><span>Wood factor adjustment</span><span><PriceDisplay value={breakdown.woodAdjustment} /></span></div>
                <div className="flex justify-between gap-4"><span>Indicative size adjustment</span><span><PriceDisplay value={breakdown.dimensionAdjustment} /></span></div>
                <div className="flex justify-between gap-4"><span>Configured feature charge</span><span>Not configured</span></div>
              </div>
              <p className="mt-3 text-xs leading-5 text-[#81796F]">
                Indicative estimate only. The wood adjustment uses the database price factor; size adjustment applies a transparent 2.5% factor relative to a 180 × 160 × 45 cm reference volume. No confirmed quotation or hidden feature charges are implied.
              </p>
            </div>

            {submitted && Object.keys(validationErrors).length > 0 && (
              <p className="mt-4 text-sm font-medium text-red-600">Review the highlighted dimensions and options before continuing.</p>
            )}
            {cartError && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{cartError} {!user && <><Link to="/login" state={{ from: `/customize/${selectedProduct?.id || ""}` }} className="font-bold underline">Sign in</Link> or <Link to="/register" className="font-bold underline">create an account</Link>.</>}</p>}
            <button type="button" disabled={adding} onClick={continueToCart} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#493326] px-5 py-3.5 text-sm font-bold text-white disabled:opacity-60">{adding ? "Saving configuration..." : "Add configured furniture to cart"} <ChevronRight size={16} /></button>
          </div>
        </aside>
      </div>
    </div>
  );
}
