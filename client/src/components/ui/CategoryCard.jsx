import { Link } from "react-router-dom";
import SafeImage from "../common/SafeImage";

export default function CategoryCard({ category }) {
  return (
    <Link
      to={`/products?category=${encodeURIComponent(category.name)}`}
      className="group block overflow-hidden rounded-2xl bg-white shadow-[0_8px_30px_rgba(73,51,38,.06)]"
    >
      <div className="aspect-[4/3] overflow-hidden bg-[#ECE5D8]">
        <SafeImage
          src={category.image}
          alt={`${category.name} furniture`}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      </div>
      <div className="px-4 py-4 text-center">
        <h3 className="font-semibold text-[#493326]">{category.name}</h3>
      </div>
    </Link>
  );
}
