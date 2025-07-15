import { Router } from "express";
import { collections } from "../Config/db.js";

const router = Router();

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
