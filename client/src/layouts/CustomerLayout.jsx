import { Outlet, Link } from "react-router-dom";
import Navbar from "../components/navigation/Navbar";
import Footer from "../components/navigation/Footer";

export default function CustomerLayout() {
  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#292521]">
      <Navbar />
      <main><Outlet /></main>
      <Footer />
    </div>
  );
}
