import "dotenv/config";
import app from "./app.js";
import { disconnectDatabase } from "./config/database.js";

const port = Number(process.env.PORT) || 5001;

const server = app.listen(port, () => {
  console.log(`WoodCraft API listening at http://localhost:${port}`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}. Closing WoodCraft API.`);
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });

  setTimeout(async () => {
    await disconnectDatabase();
    process.exit(1);
  }, 10000).unref();
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));
