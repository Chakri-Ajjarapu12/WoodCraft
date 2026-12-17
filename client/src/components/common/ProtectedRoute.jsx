import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import LoadingState from "./LoadingState";

export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingState label="Restoring your session..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) {
    return (
      <main className="grid min-h-[70vh] place-items-center px-5 text-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B58A50]">Access denied</p>
          <h1 className="mt-3 text-3xl font-semibold text-[#493326]">This page is not available for your role.</h1>
        </div>
      </main>
    );
  }
  return <Outlet />;
}
