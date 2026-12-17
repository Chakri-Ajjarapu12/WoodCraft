const routes = [
  "/", "/dashboard", "/profile", "/shop", "/custom-furniture",
  "/orders", "/about", "/wishlist", "/cart", "/login",
  "/register", "/forgot-password", "/products", "/products/1",
];

for (const route of routes) {
  try {
    const response = await fetch(`http://localhost:5173${route}`);
    console.log(`${response.status} ${route}`);
  } catch (error) {
    console.log(`unreachable ${route}`);
  }
}
