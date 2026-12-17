import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#FAF8F3] px-5 text-center">
      <div><p className="text-sm font-bold uppercase tracking-[0.2em] text-[#B58A50]">404</p><h1 className="mt-3 text-4xl font-bold text-[#493326]">Page not found</h1><Link to="/" className="mt-7 inline-block rounded-full bg-[#493326] px-6 py-3 font-bold text-white">Return home</Link></div>
    </main>
  );
}
