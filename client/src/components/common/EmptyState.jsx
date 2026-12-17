export default function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D8C3A5] bg-white px-6 py-14 text-center">
      <h3 className="text-xl font-semibold text-[#493326]">{title}</h3>
      {description && <p className="mx-auto mt-2 max-w-md text-sm text-[#81796F]">{description}</p>}
      {action}
    </div>
  );
}
