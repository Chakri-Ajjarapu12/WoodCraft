import { UserRound } from "lucide-react";

export default function ProfileCard({ name = "Arjun Mehta", email = "arjun@example.com", phone = "+91 98765 43210" }) {
  return (
    <article className="rounded-2xl border border-[#E7DFCf] bg-white p-6">
      <div className="flex items-center gap-4">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-[#493326] text-white">
          <UserRound size={24} />
        </div>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.16em] text-[#B58A50]">Customer profile</p>
          <h2 className="mt-1 truncate text-xl font-semibold text-[#493326]">{name}</h2>
        </div>
      </div>
      <dl className="mt-6 space-y-3 text-sm">
        <div className="flex justify-between gap-4"><dt className="text-[#81796F]">Email</dt><dd className="text-right">{email}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-[#81796F]">Phone</dt><dd className="text-right">{phone}</dd></div>
      </dl>
    </article>
  );
}
