const ports = [5173, 5175];
const routes = ["/login", "/register", "/forgot-password", "/"];

for (const port of ports) {
  for (const route of routes) {
    try {
      const response = await fetch(`http://localhost:${port}${route}`);
      console.log(`${port}${route} ${response.status}`);
    } catch {
      console.log(`${port}${route} unreachable`);
    }
  }
}
