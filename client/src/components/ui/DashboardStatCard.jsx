export default function DashboardStatCard({ icon: Icon, label, value, detail }) {
  return (
    <article className="rounded-2xl border border-[#E7DFCf] bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[#81796F]">{label}</p>
          <p className="mt-3 text-3xl font-bold text-[#493326]">{value}</p>
        </div>
        {Icon && (
          <div className="grid h-11 w-11 place-items-center rounded-full bg-[#F2EAD9] text-[#493326]">
            <Icon size={20} />
          </div>
        )}
      </div>
      {detail && <p className="mt-3 text-xs text-[#81796F]">{detail}</p>}
    </article>
  );
}
