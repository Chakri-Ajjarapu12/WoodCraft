import cors from "cors";
import express from "express";
import cookieParser from "cookie-parser";
import catalogRoutes from "./routes/catalogRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import shoppingRoutes from "./routes/shoppingRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import workerRoutes from "./routes/workerRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL
      ? process.env.FRONTEND_URL.split(",").map((url) => url.trim())
      : ["http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true,
  }),
);
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));
app.use(cookieParser());
app.get("/api/health", (_request, response) => {
  response.status(200).json({
    success: true,
    message: "WoodCraft API is running",
  });
});

app.use("/api", catalogRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/worker", workerRoutes);
app.use("/api", shoppingRoutes);
app.use("/api", orderRoutes);
app.use("/api", profileRoutes);

app.use((_request, _response, next) => {
  const error = new Error("Route not found");
  error.status = 404;
  next(error);
});

app.use((error, _request, response, _next) => {
  const knownStatus = error.code === "P2002" ? 409 : error.code === "P2003" ? 409 : error.code === "P2025" ? 404 : undefined;
  const statusCode = error.status || knownStatus || 500;
  if (statusCode >= 500) {
    console.error("WoodCraft server error:", error.message);
  }

  response.status(statusCode).json({
    success: false,
    message: knownStatus === 409
      ? "The operation conflicts with existing data."
      : knownStatus === 404
        ? "The requested record was not found."
        : error.message || "Internal server error",
  });
});

export default app;
