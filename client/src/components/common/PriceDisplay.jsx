export default function PriceDisplay({ value, className = "" }) {
  return <span className={className}>₹{Number(value).toLocaleString("en-IN")}</span>;
}
