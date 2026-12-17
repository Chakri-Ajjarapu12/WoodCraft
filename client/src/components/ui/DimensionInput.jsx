export default function DimensionInput({ label, name, value, unit, limits, error, onChange }) {
  const [minimum, maximum] = limits;
  return (
    <label htmlFor={`dimension-${name}`} className="block text-sm font-semibold text-[#292521]">
      {label}
      <input
        id={`dimension-${name}`}
        type="number"
        min={minimum}
        max={maximum}
        step="1"
        value={value}
        onChange={(event) => onChange(name, event.target.value)}
        className={`mt-2 w-full rounded-xl border bg-white px-3 py-3 font-normal outline-none ${
          error ? "border-red-500" : "border-[#DED5C7] focus:border-[#493326]"
        }`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `dimension-${name}-error` : undefined}
      />
      <span className="mt-1 block text-xs font-normal text-[#81796F]">{minimum}–{maximum} {unit}</span>
      {error && <span id={`dimension-${name}-error`} className="mt-1 block text-xs font-normal text-red-600">{error}</span>}
    </label>
  );
}
