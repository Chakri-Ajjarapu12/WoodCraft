import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import CustomerLayout from "./layouts/CustomerLayout";
import AdminLayout from "./layouts/AdminLayout";
import WorkerLayout from "./layouts/WorkerLayout";
import CustomerHome from "./pages/customer/CustomerHome";
import AdminHome from "./pages/admin/AdminHome";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminTaxonomy from "./pages/admin/AdminTaxonomy";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminWorkers from "./pages/admin/AdminWorkers";
import LoadingState from "./components/common/LoadingState";
const WorkerHome = lazy(() => import("./pages/worker/WorkerHome"));
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import NotFound from "./pages/NotFound";
import Catalog from "./pages/customer/Catalog";
import ProductDetail from "./pages/customer/ProductDetail";
import CustomFurniture from "./pages/customer/CustomFurniture";
import Cart from "./pages/customer/Cart";
import Wishlist from "./pages/customer/Wishlist";
import Checkout from "./pages/customer/Checkout";
import Orders from "./pages/customer/Orders";
import OrderDetail from "./pages/customer/OrderDetail";
import Profile from "./pages/customer/Profile";
import ForgotPassword from "./pages/auth/ForgotPassword";
import Dashboard from "./pages/customer/Dashboard";
import FuturePlaceholder from "./pages/FuturePlaceholder";
import ProtectedRoute from "./components/common/ProtectedRoute";
import ResetPassword from "./pages/auth/ResetPassword";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CustomerLayout />}>
          <Route index element={<CustomerHome />} />
        </Route>
        <Route element={<CustomerLayout />}>
          <Route element={<ProtectedRoute roles={["CUSTOMER"]} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders/:id" element={<OrderDetail />} />
          </Route>
          <Route path="/shop" element={<Navigate to="/products" replace />} />
          <Route path="/custom-furniture" element={<CustomFurniture />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/about" element={<FuturePlaceholder />} />
          <Route path="products" element={<Catalog />} />
          <Route path="products/:id" element={<ProductDetail />} />
          <Route path="customize/:id" element={<CustomFurniture />} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminHome />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminTaxonomy />} />
          <Route path="wood-types" element={<AdminTaxonomy />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="custom-orders" element={<AdminOrders />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="workers" element={<AdminWorkers />} />
        </Route>
        </Route>
        <Route element={<ProtectedRoute roles={["WORKER"]} />}>
        <Route path="/worker" element={<WorkerLayout />}>
          <Route index element={<Navigate to="/worker/dashboard" replace />} />
          <Route path="dashboard" element={<Suspense fallback={<LoadingState label="Loading workshop..." />}><WorkerHome /></Suspense>} />
          <Route path="orders" element={<Suspense fallback={<LoadingState label="Loading workshop..." />}><WorkerHome /></Suspense>} />
          <Route path="orders/:id" element={<Suspense fallback={<LoadingState label="Loading work order..." />}><WorkerHome /></Suspense>} />
          <Route path="production" element={<Suspense fallback={<LoadingState label="Loading production queue..." />}><WorkerHome /></Suspense>} />
        </Route>
        </Route>
        <Route path="/customer" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
