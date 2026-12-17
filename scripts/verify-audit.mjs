const routes = [
  "/", "/dashboard", "/profile", "/shop", "/products", "/products/1",
  "/custom-furniture", "/customize/1", "/cart", "/checkout", "/orders",
  "/orders/WC-1048", "/wishlist", "/about", "/login", "/register",
  "/forgot-password", "/admin", "/admin/dashboard",
  "/admin/products", "/admin/categories", "/admin/orders",
  "/admin/custom-orders", "/admin/customers", "/admin/workers",
  "/admin/payments", "/worker", "/worker/dashboard", "/worker/orders",
  "/worker/orders/WC-1048", "/worker/production", "/unknown-route",
];

for (const route of routes) {
  try {
    const response = await fetch(`http://localhost:5173${route}`);
    console.log(`${response.status} ${route}`);
  } catch (error) {
    console.log(`unreachable ${route}`);
  }
}
