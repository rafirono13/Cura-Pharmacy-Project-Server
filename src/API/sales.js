import { Router } from "express";
import { collections } from "../Config/db.js";

const router = Router();

// Route to get sales statistics for a specific seller
router.get("/seller-stats", async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) {
      return res.status(400).send({ message: "Seller email is required." });
    }

    const pipeline = [
      // 1. Find all payments that contain at least one item from the seller
      { $match: { "items.sellerEmail": email } },
      // 2. Deconstruct the items array to process each item individually
      { $unwind: "$items" },
      // 3. Filter again to only keep items from the specific seller
      { $match: { "items.sellerEmail": email } },
      // 4. Group by payment status and calculate totals for this seller's items
      {
        $group: {
          _id: "$status", // Group by 'paid' or 'pending'
          totalAmount: {
            $sum: { $multiply: ["$items.price", "$items.quantity"] },
          },
        },
      },
    ];

    const results = await collections.paymentsCollection
      .aggregate(pipeline)
      .toArray();

    // Initialize stats
    let paidTotal = 0;
    let pendingTotal = 0;

    results.forEach((result) => {
      if (result._id === "paid") {
        paidTotal = result.totalAmount;
      } else if (result._id === "pending") {
        pendingTotal = result.totalAmount;
      }
    });

    res.status(200).send({ paidTotal, pendingTotal });
  } catch (error) {
    console.error("Error fetching seller stats:", error);
    res.status(500).send({ message: "Failed to fetch seller statistics" });
  }
});

// Route to get overall sales statistics for the admin homepage
router.get("/admin-stats", async (req, res) => {
  try {
    const pipeline = [
      {
        $group: {
          _id: "$status",
          totalAmount: { $sum: "$amount" },
        },
      },
    ];

    const results = await collections.paymentsCollection
      .aggregate(pipeline)
      .toArray();

    // Initialize stats
    let paidTotal = 0;
    let pendingTotal = 0;

    // Process the aggregation results
    results.forEach((result) => {
      if (result._id === "paid") {
        paidTotal = result.totalAmount;
      } else if (result._id === "pending") {
        pendingTotal = result.totalAmount;
      }
    });

    // Total revenue is the sum of all *paid* transactions
    const totalRevenue = paidTotal;

    res.status(200).send({
      totalRevenue,
      paidTotal,
      pendingTotal,
    });
  } catch (error) {
    console.error("Error fetching admin stats:", error);
    res.status(500).send({ message: "Failed to fetch admin statistics" });
  }
});

router.get("/", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const pipeline = [];

    const matchStage = {
      $match: { status: "paid" },
    };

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

      // This creates a date at the very end of the specified day in UTC.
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

      matchStage.$match.createdAt = {
        $gte: startOfDay,
        $lte: endOfDay,
      };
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
    console.error("Error generating sales report:", error);
    res.status(500).send({ message: "Failed to generate sales report" });
  }
});

export default router;
