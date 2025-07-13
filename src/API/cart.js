import { Router } from "express";
import { collections } from "../Config/db.js";

const router = Router();
// Get cart for a specific user
router.get("/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const cart = await collections.cartCollection.findOne({ userEmail: email });

    if (!cart) {
      return res.status(200).send({ userEmail: email, items: [] });
    }
    res.status(200).send(cart);
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch cart", error });
  }
});

// Post for add or update something in the cart
router.post("/", async (req, res) => {
  try {
    const { userEmail, medicineId, name, price, company, sellerEmail } =
      req.body;

    if (!userEmail || !medicineId) {
      return res
        .status(400)
        .send({ message: "User email and medicine ID are required." });
    }

    const query = { userEmail };
    const update = {
      $setOnInsert: { createdAt: new Date() }, // Set creation date only once
      $push: {
        items: {
          medicineId,
          name,
          price,
          company,
          quantity: 1, // Start with quantity 1
          sellerEmail,
        },
      },
    };
    const options = { upsert: true, returnDocument: "after" };

    // Find the user's cart, or create it if it doesn't exist
    let cart = await collections.cartCollection.findOne(query);

    if (cart && cart.items.some((item) => item.medicineId === medicineId)) {
      // If item already exists, just increment its quantity
      const updateQuantity = {
        $inc: { "items.$[elem].quantity": 1 },
      };
      const arrayFilters = [{ "elem.medicineId": { $eq: medicineId } }];
      const result = await collections.cartCollection.findOneAndUpdate(
        query,
        updateQuantity,
        { arrayFilters, returnDocument: "after" }
      );
      res.status(200).send(result.value);
    } else {
      // If cart exists but item doesn't, or cart doesn't exist, push new item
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
// patch update an item's quantity
router.patch("/update-quantity", async (req, res) => {
  try {
    const { userEmail, medicineId, quantity } = req.body;
    if (!userEmail || !medicineId || quantity === undefined) {
      return res.status(400).send({
        message: "User email, medicine ID, and quantity are required.",
      });
    }
    if (quantity <= 0) {
      // If quantity is 0 or less, remove the item instead
      const result = await collections.cartCollection.updateOne(
        { userEmail },
        { $pull: { items: { medicineId } } },
        { returnDocument: "after" }
      );
      return res.status(200).send(result.value);
    }
    // OtherWise update the quantity
    const query = { userEmail, "items.medicineId": medicineId };
    const update = { $set: { "items.$.quantity": quantity } };
    const result = await collections.cartCollection.findOneAndUpdate(
      query,
      update,
      { returnDocument: "after" }
    );
    res.status(200).send(result.value);
  } catch {
    res.status(500).send({ message: "Failed to update quantity", error });
  }
});

// Delete a specific item from the cart
router.delete("/item", async (req, res) => {
  try {
    const { userEmail, medicineId } = req.body;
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
