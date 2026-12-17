const base = "http://localhost:5001/api";
const routes = [
  "/health",
  "/products",
  "/products?page=1&limit=12&sort=price_asc",
  "/categories",
  "/wood-types",
  "/products/not-a-uuid",
];

for (const route of routes) {
  try {
    const response = await fetch(`${base}${route}`);
    const body = await response.text();
    console.log(`${response.status} ${route} ${body.slice(0, 180)}`);
  } catch (error) {
    console.log(`unreachable ${route}: ${error.message}`);
  }
}
