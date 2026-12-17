const apiBase = "http://localhost:5001/api";

const productsResponse = await fetch(`${apiBase}/products?limit=1`);
const productsBody = await productsResponse.json();
const woodResponse = await fetch(`${apiBase}/wood-types`);
const woodBody = await woodResponse.json();
const productId = productsBody.data?.[0]?.id;

console.log(`GET /api/products ${productsResponse.status}, rows ${productsBody.data?.length || 0}`);
console.log(`GET /api/wood-types ${woodResponse.status}, rows ${woodBody.data?.length || 0}`);

if (productId) {
  for (const route of [`/custom-furniture`, `/customize/${productId}`, `/cart`]) {
    const response = await fetch(`http://localhost:5173${route}`);
    console.log(`Frontend ${response.status} ${route}`);
  }
}
