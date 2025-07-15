import { Router } from "express";
import { collections } from "../Config/db.js";
import Stripe from "stripe";
import { ObjectId } from "mongodb";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const router = Router();

// --- POST/PATCH Routes ---

// INITIATE a pending payment from the cart.
router.post("/initiate", async (req, res) => {
  try {
    const { userEmail, items, amount } = req.body;
    const filter = { userEmail: userEmail, status: "pending" };
    const updateDoc = {
      $set: {
        userEmail,
        items,
        amount,
        status: "pending",
        createdAt: new Date(),
      },
    };
    const options = { upsert: true };
    await collections.paymentsCollection.updateOne(filter, updateDoc, options);
    const pendingOrder = await collections.paymentsCollection.findOne(filter);
    res.status(201).send(pendingOrder);
  } catch (error) {
    res.status(500).send({ message: "Failed to initiate payment." });
  }
});

// CREATE PAYMENT INTENT (Stripe)
router.post("/create-payment-intent", async (req, res) => {
  try {
    const { price } = req.body;
    const amount = parseInt(price * 100);
    if (!amount || amount < 5000) {
      return res.status(400).send({ message: "Invalid amount." });
    }
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount,
      currency: "bdt",
      payment_method_types: ["card"],
    });
    res.status(200).send({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    res.status(500).send({ message: "Failed to create payment intent." });
  }
});

// COMPLETE the payment after successful Stripe interaction.
router.patch("/:id/complete", async (req, res) => {
  try {
    const { id } = req.params;
    const { transactionId } = req.body;
    const filter = { _id: new ObjectId(id) };
    const updateDoc = {
      $set: { status: "paid", transactionId: transactionId },
    };
    await collections.paymentsCollection.updateOne(filter, updateDoc);
    const payment = await collections.paymentsCollection.findOne(filter);
    if (payment) {
      await collections.cartCollection.deleteOne({
        userEmail: payment.userEmail,
      });
    }
    res.status(200).send({ message: "Payment completed successfully." });
  } catch (error) {
    res.status(500).send({ message: "Failed to complete payment." });
  }
});

// --- GET Routes (Reordered for correctness) ---

// GET seller's payment history (Specific route)
router.get("/seller", async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) {
      return res
        .status(400)
        .send({ message: "Seller email query is required." });
    }
    const query = { "items.sellerEmail": email };
    const payments = await collections.paymentsCollection
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();
    res.status(200).send(payments);
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch payment history" });
  }
});

// GET user's payment history (Specific route)
router.get("/history/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const payments = await collections.paymentsCollection
      .find({ userEmail: email })
      .sort({ createdAt: -1 })
      .toArray();
    res.status(200).send(payments);
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch payment history" });
  }
});

// GET a single payment by its ID or Transaction ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    let payment;
    if (ObjectId.isValid(id)) {
      payment = await collections.paymentsCollection.findOne({
        _id: new ObjectId(id),
      });
    }
    if (!payment) {
      payment = await collections.paymentsCollection.findOne({
        transactionId: id,
      });
    }
    if (!payment) {
      return res.status(404).send({ message: "Payment not found." });
    }
    res.status(200).send(payment);
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch payment details" });
  }
});

// --- DELETE Route ---

// DELETE a pending payment (cancel order)
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid payment ID format." });
    }
    const filter = { _id: new ObjectId(id), status: "pending" };
    const result = await collections.paymentsCollection.deleteOne(filter);
    if (result.deletedCount === 0) {
      return res
        .status(404)
        .send({ message: "Pending payment not found or already processed." });
    }
    res.status(200).send({ message: "Pending payment cancelled.", ...result });
  } catch (error) {
    res.status(500).send({ message: "Failed to cancel payment." });
  }
});

export default router;
