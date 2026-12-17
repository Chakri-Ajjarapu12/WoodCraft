import { useLocation } from "react-router-dom";
import WorkerAssignmentDetail from "./WorkerAssignmentDetail";
import WorkerDashboard from "./WorkerDashboard";
import WorkerOrders from "./WorkerOrders";

export default function WorkerHome() {
  const { pathname } = useLocation();

  if (pathname.includes("/orders/")) return <WorkerAssignmentDetail />;
  if (pathname.endsWith("/orders") || pathname.endsWith("/production")) return <WorkerOrders />;
  return <WorkerDashboard />;
}
