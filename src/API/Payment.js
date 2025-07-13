import { Router } from "express";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const router = Router();

// Creating Payment Inetent
router.post("/create-payment-intent", async (req, res) => {
  try {
    const { price } = req.body;
    const amount = parseInt(price); //Reminder: DO NOT multiply by 100 for BDT

    if (!amount || amount < 50) {
      return res.status(400).send({ message: "Invalid amount" });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "bdt",
      payment_method_types: ["card"],
    });

    res.status(200).send({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    console.error("Error creating payment intent:", error);
    res.status(500).send({ message: "Failed to create payment intent" });
  }
});

// Save the payment info in the DB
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

export default router;
