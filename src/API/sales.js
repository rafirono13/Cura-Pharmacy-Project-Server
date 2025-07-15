import { Router } from "express";
import { collections } from "../Config/db.js";

const router = Router();

// GET /sales-report
// This route generates a sales report, optionally filtered by a date range.
router.get("/", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // --- Start of the Aggregation Pipeline ---
    const pipeline = [];

    // Stage 1: Match only 'paid' orders.
    const matchStage = {
      $match: { status: "paid" },
    };

    // If startDate and endDate are provided, add a date filter to the match stage.
    if (startDate && endDate) {
      matchStage.$match.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }
    pipeline.push(matchStage);

    // Stage 2: Deconstruct the 'items' array.
    // This creates a separate document for each medicine in an order.
    pipeline.push({
      $unwind: "$items",
    });

    // Stage 3: Reshape the data for the report.
    // We'll select and rename fields to be more report-friendly.
    pipeline.push({
      $project: {
        _id: 0, // Exclude the default _id
        medicineName: "$items.name",
        sellerEmail: "$items.sellerEmail",
        buyerEmail: "$userEmail",
        quantity: "$items.quantity",
        unitPrice: "$items.price",
        totalPrice: { $multiply: ["$items.quantity", "$items.price"] },
        saleDate: "$createdAt",
      },
    });

    // Stage 4: Sort the results by date, newest first.
    pipeline.push({
      $sort: { saleDate: -1 },
    });
    // --- End of the Aggregation Pipeline ---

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
