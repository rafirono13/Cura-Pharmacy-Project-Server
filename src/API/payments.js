import { Router } from "express";
import { collections } from "../Config/db.js";
import Stripe from "stripe";

// Make sure to add STRIPE_SECRET_KEY to your .env file
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const router = Router();

// --- CREATE PAYMENT INTENT ---
router.post("/create-payment-intent", async (req, res) => {
  try {
    const { price } = req.body;
    const amount = parseInt(price * 100); // Convert to paisa for Stripe

    if (!amount || amount < 5000) {
      // 5000 paisa = 50 BDT
      return res.status(400).send({ message: "Invalid amount." });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount,
      currency: "bdt",
      payment_method_types: ["card"],
    });

    res.status(200).send({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error) {
    console.error("Error creating payment intent:", error);
    res.status(500).send({ message: "Failed to create payment intent." });
  }
});

// --- SAVE PAYMENT TO DB ---
// This runs AFTER the payment is successful on the frontend
router.post("/", async (req, res) => {
  try {
    const paymentInfo = req.body;

    // Add a createdAt timestamp
    const paymentWithDate = { ...paymentInfo, createdAt: new Date() };

    const result = await collections.paymentsCollection.insertOne(
      paymentWithDate
    );

    // After saving payment, clear the user's cart
    await collections.cartCollection.deleteOne({
      userEmail: paymentInfo.userEmail,
    });

    res.status(201).send(result);
  } catch (error) {
    console.error("Error saving payment:", error);
    res.status(500).send({ message: "Failed to save payment." });
  }
});
// Get a single payment by transaction ID
router.get("/:transactionId", async (req, res) => {
  try {
    const { transactionId } = req.params;
    const payment = await collections.paymentsCollection.findOne({
      transactionId,
    });
    if (!payment) {
      return res.status(404).send({ message: "Payment not found." });
    }
    res.status(200).send(payment);
  } catch (error) {
    console.error("Error fetching payment:", error);
    res.status(500).send({ message: "Failed to fetch payment details" });
  }
});

// --- GET PAYMENT HISTORY FOR A SELLER ---
router.get("/seller", async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) {
      return res
        .status(400)
        .send({ message: "Seller email query is required." });
    }
    // Find all payments where ANY item's sellerEmail matches
    const query = { "items.sellerEmail": email };
    const payments = await collections.paymentsCollection.find(query).toArray();
    res.status(200).send(payments);
  } catch (error) {
    console.error("Error fetching seller payments:", error);
    res.status(500).send({ message: "Failed to fetch payment history" });
  }
});

export default router;
