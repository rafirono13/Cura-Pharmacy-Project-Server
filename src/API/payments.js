import { Router } from "express";
import { collections } from "../Config/db.js";

const router = Router();

// GET payment records for a specific seller
// A seller will call '/payments/seller?email=...'
router.get("/seller", async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) {
      return res
        .status(400)
        .send({ message: "Seller email query is required." });
    }

    // Find all payments where the sellerEmail matches
    const query = { sellerEmail: email };
    const payments = await collections.paymentsCollection.find(query).toArray();

    res.status(200).send(payments);
  } catch (error) {
    console.error("Error fetching seller payments:", error);
    res.status(500).send({ message: "Failed to fetch payment history" });
  }
});

// We will add a POST /payments route later when building the user's checkout flow.

export default router;
