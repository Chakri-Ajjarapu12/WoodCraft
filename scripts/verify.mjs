async function verify() {
  const healthResponse = await fetch("http://localhost:5000/api/health");
  const health = await healthResponse.json();

  if (!healthResponse.ok || health.success !== true) {
    throw new Error(`Health check failed: ${JSON.stringify(health)}`);
  }

  const frontendResponse = await fetch("http://localhost:5173");

  console.log(JSON.stringify(health));
  console.log(`Frontend status: ${frontendResponse.status}`);
}

verify().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
