import { Router } from "express";
import { collections } from "../Config/db.js";
import verifyToken from "../Middlewares/verifyToken.js";
import verifyAdmin from "../Middlewares/verifyAdmin.js";
import verifySeller from "../Middlewares/verifySeller.js";

const router = Router();

// GET seller's stats (Seller Only)
router.get("/seller-stats", verifyToken, verifySeller, async (req, res) => {
  try {
    const { email } = req.query;
    if (req.user.email !== email) {
      return res
        .status(403)
        .send({ message: "Forbidden: You can only access your own stats." });
    }
    // ... (rest of logic unchanged)
    const pipeline = [
      { $match: { "items.sellerEmail": email } },
      { $unwind: "$items" },
      { $match: { "items.sellerEmail": email } },
      {
        $group: {
          _id: "$status",
          totalAmount: {
            $sum: { $multiply: ["$items.price", "$items.quantity"] },
          },
        },
      },
    ];
    const results = await collections.paymentsCollection
      .aggregate(pipeline)
      .toArray();
    let paidTotal = 0,
      pendingTotal = 0;
    results.forEach((result) => {
      if (result._id === "paid") paidTotal = result.totalAmount;
      else if (result._id === "pending") pendingTotal = result.totalAmount;
    });
    res.status(200).send({ paidTotal, pendingTotal });
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch seller statistics" });
  }
});

// GET admin stats (Admin Only)
router.get("/admin-stats", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const pipeline = [
      { $group: { _id: "$status", totalAmount: { $sum: "$amount" } } },
    ];
    const results = await collections.paymentsCollection
      .aggregate(pipeline)
      .toArray();
    let paidTotal = 0,
      pendingTotal = 0;
    results.forEach((result) => {
      if (result._id === "paid") paidTotal = result.totalAmount;
      else if (result._id === "pending") pendingTotal = result.totalAmount;
    });
    const totalRevenue = paidTotal;
    res.status(200).send({ totalRevenue, paidTotal, pendingTotal });
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch admin statistics" });
  }
});

// GET sales report (Admin Only)
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const pipeline = [];
    const matchStage = { $match: { status: "paid" } };
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const startOfDay = new Date(
        Date.UTC(
          start.getUTCFullYear(),
          start.getUTCMonth(),
          start.getUTCDate(),
          0,
          0,
          0,
          0
        )
      );
      const endOfDay = new Date(
        Date.UTC(
          end.getUTCFullYear(),
          end.getUTCMonth(),
          end.getUTCDate(),
          23,
          59,
          59,
          999
        )
      );
      matchStage.$match.createdAt = { $gte: startOfDay, $lte: endOfDay };
    }
    pipeline.push(matchStage);
    pipeline.push({ $unwind: "$items" });
    pipeline.push({
      $project: {
        _id: 0,
        medicineName: "$items.name",
        sellerEmail: "$items.sellerEmail",
        buyerEmail: "$userEmail",
        quantity: "$items.quantity",
        unitPrice: "$items.price",
        totalPrice: { $multiply: ["$items.quantity", "$items.price"] },
        saleDate: "$createdAt",
      },
    });
    pipeline.push({ $sort: { saleDate: -1 } });
    const salesReport = await collections.paymentsCollection
      .aggregate(pipeline)
      .toArray();
    res.status(200).send(salesReport);
  } catch (error) {
    res.status(500).send({ message: "Failed to generate sales report" });
  }
});

export default router;
