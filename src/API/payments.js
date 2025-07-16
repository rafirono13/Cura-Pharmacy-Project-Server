import { Router } from "express";
import { collections } from "../Config/db.js";
import Stripe from "stripe";
import { ObjectId } from "mongodb";
import verifyToken from "../Middlewares/verifyToken.js";
import verifyAdmin from "../Middlewares/verifyAdmin.js";
import verifySeller from "../Middlewares/verifySeller.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const router = Router();

// GET user's own stats (Protected)
router.get("/user-stats", verifyToken, async (req, res) => {
  try {
    const { email } = req.query;
    if (req.user.email !== email) {
      return res
        .status(403)
        .send({ message: "Forbidden: You can only access your own stats." });
    }
    // ... (rest of logic unchanged)
    const pipeline = [
      { $match: { userEmail: email } },
      {
        $group: {
          _id: "$status",
          totalAmount: { $sum: "$amount" },
          orderCount: { $sum: 1 },
        },
      },
    ];
    const results = await collections.paymentsCollection
      .aggregate(pipeline)
      .toArray();
    let totalSpent = 0,
      totalOrders = 0,
      pendingOrders = 0;
    results.forEach((result) => {
      totalOrders += result.orderCount;
      if (result._id === "paid") totalSpent = result.totalAmount;
      if (result._id === "pending") pendingOrders = result.orderCount;
    });
    res.status(200).send({ totalSpent, totalOrders, pendingOrders });
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch user statistics" });
  }
});

// GET all payments (Admin Only)
router.get("/admin/all", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const payments = await collections.paymentsCollection
      .find()
      .sort({ createdAt: -1 })
      .toArray();
    res.status(200).send(payments);
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch all payments" });
  }
});

// INITIATE a pending payment (Protected)
router.post("/initiate", verifyToken, async (req, res) => {
  try {
    const { userEmail, items, amount } = req.body;
    if (req.user.email !== userEmail) {
      return res.status(403).send({
        message: "Forbidden: You can only initiate payments for yourself.",
      });
    }
    // ... (rest of logic unchanged)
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

// CREATE PAYMENT INTENT (Protected)
router.post("/create-payment-intent", verifyToken, async (req, res) => {
  try {
    const { price } = req.body;
    const amount = parseInt(price * 100);
    if (!amount || amount < 50)
      return res
        .status(400)
        .send({ message: "Invalid amount. Minimum is 0.50 BDT" });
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

// COMPLETE the payment (Protected)
router.patch("/:id/complete", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { transactionId } = req.body;
    const filter = { _id: new ObjectId(id) };
    // Security check: ensure user owns the payment
    const paymentToUpdate = await collections.paymentsCollection.findOne(
      filter
    );
    if (paymentToUpdate?.userEmail !== req.user.email) {
      return res
        .status(403)
        .send({ message: "Forbidden: You cannot complete this payment." });
    }
    const updateDoc = {
      $set: { status: "paid", transactionId: transactionId },
    };
    await collections.paymentsCollection.updateOne(filter, updateDoc);
    await collections.cartCollection.deleteOne({
      userEmail: paymentToUpdate.userEmail,
    });
    res.status(200).send({ message: "Payment completed successfully." });
  } catch (error) {
    res.status(500).send({ message: "Failed to complete payment." });
  }
});

// ACCEPT a payment (Admin Only)
router.patch("/:id/accept", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id))
      return res.status(400).send({ message: "Invalid payment ID format." });
    const filter = { _id: new ObjectId(id), status: "pending" };
    const updateDoc = { $set: { status: "paid" } };
    const result = await collections.paymentsCollection.updateOne(
      filter,
      updateDoc
    );
    if (result.matchedCount === 0)
      return res
        .status(404)
        .send({ message: "Pending payment not found or already accepted." });
    res.status(200).send({ message: "Payment accepted.", ...result });
  } catch (error) {
    res.status(500).send({ message: "Failed to accept payment." });
  }
});

// GET seller's payment history (Seller Only)
router.get("/seller", verifyToken, verifySeller, async (req, res) => {
  try {
    const { email } = req.query;
    if (req.user.email !== email) {
      return res.status(403).send({
        message: "Forbidden: You can only access your own sales history.",
      });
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

// GET user's payment history (Protected)
router.get("/history/:email", verifyToken, async (req, res) => {
  try {
    const { email } = req.params;
    if (req.user.email !== email) {
      return res.status(403).send({
        message: "Forbidden: You can only access your own payment history.",
      });
    }
    const payments = await collections.paymentsCollection
      .find({ userEmail: email })
      .sort({ createdAt: -1 })
      .toArray();
    res.status(200).send(payments);
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch payment history" });
  }
});

// GET a single payment by its ID (Protected)
router.get("/:id", verifyToken, async (req, res) => {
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
    // Security check: ensure user owns the payment or is an admin
    const user = await collections.userCollection.findOne({
      email: req.user.email,
    });
    if (payment.userEmail !== req.user.email && user?.role !== "admin") {
      return res
        .status(403)
        .send({ message: "Forbidden: You cannot view this payment." });
    }
    res.status(200).send(payment);
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch payment details" });
  }
});

// DELETE a pending payment (cancel order) (Protected)
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id))
      return res.status(400).send({ message: "Invalid payment ID format." });
    const filter = { _id: new ObjectId(id), status: "pending" };
    // Security check: ensure user owns the payment
    const paymentToDelete = await collections.paymentsCollection.findOne(
      filter
    );
    if (paymentToDelete?.userEmail !== req.user.email) {
      return res
        .status(403)
        .send({ message: "Forbidden: You cannot cancel this order." });
    }
    const result = await collections.paymentsCollection.deleteOne(filter);
    if (result.deletedCount === 0)
      return res
        .status(404)
        .send({ message: "Pending payment not found or already processed." });
    res.status(200).send({ message: "Pending payment cancelled.", ...result });
  } catch (error) {
    res.status(500).send({ message: "Failed to cancel payment." });
  }
});

export default router;
