import { Quote } from "lucide-react";

export default function TestimonialCard({ testimonial }) {
  return (
    <article className="rounded-2xl border border-[#E7DFCf] bg-white p-6">
      <Quote size={24} className="text-[#B58A50]" />
      <p className="mt-5 leading-7 text-[#292521]">“{testimonial.quote}”</p>
      <div className="mt-6">
        <p className="font-semibold text-[#493326]">{testimonial.name}</p>
        <p className="mt-1 text-xs text-[#81796F]">{testimonial.location} · Sample testimonial</p>
      </div>
    </article>
  );
}
