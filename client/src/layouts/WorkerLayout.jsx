import { useState } from "react";
import { ClipboardCheck, LayoutDashboard, LogOut, Menu, PackageSearch, X } from "lucide-react";
import { Outlet, Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function WorkerLayout() {
  const [open, setOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = [
    { to: "/worker/dashboard", icon: LayoutDashboard, label: "Dashboard", end: true },
    { to: "/worker/orders", icon: PackageSearch, label: "My assignments" },
    { to: "/worker/production", icon: ClipboardCheck, label: "Production queue", end: true },
  ];

  const handleLogout = async () => {
    setLogoutError("");
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(error?.response?.data?.message || "Could not sign out. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1E8] text-[#292521]">
      {open && <button aria-label="Close navigation" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/40 lg:hidden" />}
      <aside className={`${open ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-50 w-64 overflow-y-auto bg-[#493326] text-white transition-transform duration-200 lg:translate-x-0`}>
        <div className="flex h-20 items-center justify-between px-6">
          <Link to="/" className="text-xl font-bold">WOOD<span className="text-[#D8C3A5]">CRAFT</span></Link>
          <button onClick={() => setOpen(false)} className="rounded p-2 text-white/70 hover:bg-white/10 lg:hidden" aria-label="Close navigation"><X size={20} /></button>
        </div>
        <p className="px-6 pb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#D8C3A5]/75">Workshop</p>
        <nav className="space-y-1 px-3 pb-6">
          {items.map(({ to, icon: Icon, label, end }) => <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-4 py-3 text-sm ${isActive ? "bg-white/12 text-white" : "text-white/65 hover:bg-white/8 hover:text-white"}`}><Icon size={18} />{label}</NavLink>)}
        </nav>
      </aside>
      <main className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-[#E5DDCF] bg-[#FAF8F3]/95 px-4 backdrop-blur sm:px-6 lg:h-20 lg:px-8">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-[#493326] hover:bg-[#F1E8DA] lg:hidden" aria-label="Open navigation"><Menu size={21} /></button>
          <p className="hidden text-xs text-[#81796F] sm:block">WoodCraft · Production workspace</p>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block"><p className="text-sm font-semibold text-[#493326]">{user?.name || "Workshop worker"}</p><p className="text-xs text-[#81796F]">Worker</p></div>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-[#493326] text-xs font-bold text-white">{(user?.name || "W").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</div>
            <button onClick={handleLogout} className="inline-flex items-center gap-2 rounded-lg border border-[#DED5C7] px-3 py-2 text-sm font-medium text-[#493326] hover:bg-[#F1E8DA]" title="Sign out"><LogOut size={16} /><span className="hidden sm:inline">Sign out</span></button>
          </div>
        </header>
        {logoutError && <p role="alert" className="mx-4 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-6 lg:mx-8">{logoutError}</p>}
        <div className="p-4 sm:p-6 lg:p-8"><Outlet /></div>
      </main>
    </div>
  );
}
