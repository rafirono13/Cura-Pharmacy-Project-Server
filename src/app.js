import express from "express";
import cors from "cors";
import userRoutes from "./API/Users.js";
import medicineRoutes from "./API/medicines.js";
import adRoutes from "./API/ads.js";
import paymentRoutes from "./API/payments.js";
import bannerRoutes from "./API/banner.js";
import categoryRoutes from "./API/categories.js";
import cartRoutes from "./API/cart.js";
import salesRoutes from "./API/sales.js";

export async function initializeServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.get("/", (req, res) => res.send("Server is running..."));

  // User Routes
  app.use("/users", userRoutes);
  app.use("/medicines", medicineRoutes);
  app.use("/ads", adRoutes);
  app.use("/payments", paymentRoutes);
  app.use("/banners", bannerRoutes);
  app.use("/categories", categoryRoutes);
  app.use("/cart", cartRoutes);
  app.use("/sales-report", salesRoutes);
  return app;
}
