const base = "http://localhost:5001/api";

for (const route of ["/health", "/products", "/categories", "/wood-types"]) {
  const response = await fetch(`${base}${route}`, {
    headers: { Origin: "http://localhost:5173" },
  });
  const body = await response.json();
  console.log(`${response.status} ${route}`);
  console.log(`CORS ${response.headers.get("access-control-allow-origin") || "none"}`);
  if (route === "/products") {
    console.log(`Real product rows: ${body.data?.length || 0}`);
  }

  for (const route of ["/", "/products", "/login"]) {
    const response = await fetch(`http://localhost:5173${route}`);
    console.log(`Frontend ${response.status} ${route}`);
  }
  if (!response.ok) process.exitCode = 1;
}
