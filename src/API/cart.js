import { Router } from "express";
import { collections } from "../Config/db.js";
import verifyToken from "../Middlewares/verifyToken.js";

const router = Router();

// Get cart for a specific user (Protected)
router.get("/:email", verifyToken, async (req, res) => {
  try {
    const { email } = req.params;
    if (req.user.email !== email) {
      return res
        .status(403)
        .send({ message: "Forbidden: You can only access your own cart." });
    }
    const cart = await collections.cartCollection.findOne({ userEmail: email });
    if (!cart) {
      return res.status(200).send({ userEmail: email, items: [] });
    }
    res.status(200).send(cart);
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch cart", error });
  }
});

// Post for add or update something in the cart (Protected)
router.post("/", verifyToken, async (req, res) => {
  try {
    const { userEmail, medicineId, name, price, company, sellerEmail } =
      req.body;
    if (req.user.email !== userEmail) {
      return res.status(403).send({
        message: "Forbidden: You can only add items to your own cart.",
      });
    }
    // ... (rest of the logic is unchanged)
    if (!userEmail || !medicineId) {
      return res
        .status(400)
        .send({ message: "User email and medicine ID are required." });
    }
    const query = { userEmail };
    const update = {
      $setOnInsert: { createdAt: new Date() },
      $push: {
        items: { medicineId, name, price, company, quantity: 1, sellerEmail },
      },
    };
    const options = { upsert: true, returnDocument: "after" };
    let cart = await collections.cartCollection.findOne(query);
    if (cart && cart.items.some((item) => item.medicineId === medicineId)) {
      const updateQuantity = { $inc: { "items.$[elem].quantity": 1 } };
      const arrayFilters = [{ "elem.medicineId": { $eq: medicineId } }];
      const result = await collections.cartCollection.findOneAndUpdate(
        query,
        updateQuantity,
        { arrayFilters, returnDocument: "after" }
      );
      res.status(200).send(result.value);
    } else {
      const result = await collections.cartCollection.findOneAndUpdate(
        query,
        update,
        options
      );
      res.status(201).send(result.value);
    }
  } catch (error) {
    res.status(500).send({ message: "Failed to add to cart", error });
  }
});

// patch update an item's quantity (Protected)
router.patch("/update-quantity", verifyToken, async (req, res) => {
  try {
    const { userEmail, medicineId, quantity } = req.body;
    if (req.user.email !== userEmail) {
      return res
        .status(403)
        .send({ message: "Forbidden: You can only update your own cart." });
    }
    // ... (rest of the logic is unchanged)
    if (!userEmail || !medicineId || quantity === undefined) {
      return res.status(400).send({
        message: "User email, medicine ID, and quantity are required.",
      });
    }
    if (quantity <= 0) {
      const result = await collections.cartCollection.updateOne(
        { userEmail },
        { $pull: { items: { medicineId } } },
        { returnDocument: "after" }
      );
      return res.status(200).send(result.value);
    }
    const query = { userEmail, "items.medicineId": medicineId };
    const update = { $set: { "items.$.quantity": quantity } };
    const result = await collections.cartCollection.findOneAndUpdate(
      query,
      update,
      { returnDocument: "after" }
    );
    res.status(200).send(result.value);
  } catch (error) {
    res.status(500).send({ message: "Failed to update quantity", error });
  }
});

// Delete a specific item from the cart (Protected)
router.delete("/item", verifyToken, async (req, res) => {
  try {
    const { userEmail, medicineId } = req.body;
    if (req.user.email !== userEmail) {
      return res.status(403).send({
        message: "Forbidden: You can only delete from your own cart.",
      });
    }
    // ... (rest of the logic is unchanged)
    if (!userEmail || !medicineId) {
      return res
        .status(400)
        .send({ message: "Email and medicine ID are required." });
    }
    const query = { userEmail };
    const update = { $pull: { items: { medicineId } } };
    const result = await collections.cartCollection.findOneAndUpdate(
      query,
      update,
      { returnDocument: "after" }
    );
    res.status(200).send(result.value);
  } catch (error) {
    res.status(500).send({ message: "Failed to remove item", error });
  }
});

export default router;
