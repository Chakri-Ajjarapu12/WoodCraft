import { Star } from "lucide-react";

export default function RatingStars({ rating, reviews }) {
  return (
    <div className="flex items-center gap-1 text-sm">
      <Star size={14} fill="#B58A50" className="text-[#B58A50]" />
      <span className="font-semibold">{rating}</span>
      {reviews != null && <span className="text-[#81796F]">({reviews})</span>}
    </div>
  );
}
