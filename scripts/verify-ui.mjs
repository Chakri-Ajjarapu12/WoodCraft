const routes = [
  "/", "/products", "/products/1", "/customize/1", "/cart", "/checkout",
  "/orders", "/orders/WC-1048", "/profile", "/login", "/register",
  "/forgot-password", "/admin/dashboard", "/admin/products",
  "/admin/orders", "/worker/dashboard", "/worker/orders",
  "/worker/orders/WC-1048", "/worker/production",
];

for (const route of routes) {
  const response = await fetch(`http://localhost:5174${route}`);
  console.log(`${response.status} ${route}`);
  if (!response.ok) process.exitCode = 1;
}
