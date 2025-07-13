import { Router } from "express";
import { collections } from "../Config/db.js";
import { ObjectId } from "mongodb";

const router = Router();

// New routes
// GET all users (for admin)
router.get("/", async (req, res) => {
  try {
    const users = await collections.userCollection.find().toArray();
    res.status(200).send(users);
  } catch (error) {
    console.error("Error fetching all users:", error);
    res.status(500).send({ message: "Failed to fetch users" });
  }
});

// Patch to update a user's role (for admin)
router.patch("/:email", async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid user ID format." });
    }
    if (!["user", "seller", "admin"].includes(role)) {
      return res.status(400).send({ message: "Invalid role specified." });
    }
    const filter = { _id: new ObjectId(id) };
    const updateDoc = { $set: { role: role } };
    const result = await collections.userCollection.updateOne(
      filter,
      updateDoc
    );
    if (result.matchedCount === 0) {
      return res.status(404).send({ message: "User not found." });
    }
    res.status(200).send({ message: "User role updated", ...result });
  } catch (error) {
    console.error("Error updating user role:", error);
    res.status(500).send({ message: "Failed to update user role" });
  }
});

// Old routes
router.post("/", async (req, res) => {
  try {
    const user = req.body;

    if (!user.email) {
      res.status(400).send("Email is required");
      return;
    }

    const query = { email: user.email };
    const existingUser = await collections.userCollection.findOne(query);

    if (existingUser) {
      return res
        .status(200) // Changed from 409
        .send({ message: "User already exists", insertedId: null });
    }

    const result = await collections.userCollection.insertOne(user);
    res.status(201).send(result);
  } catch (error) {
    console.error("Error creating user:", error);
    res.status(500).send(error.message);
  }
});

router.get("/:email", async (req, res) => {
  try {
    const email = req.params.email;
    if (!email) {
      return res.status(400).send({ message: "Email parameter is required." });
    }
    const query = { email: email };

    // This is the standard and correct way to define projection options.
    const options = {
      projection: {
        role: 1, // 1 means include this field
      },
    };

    // Pass the query and the options to findOne()
    const user = await collections.userCollection.findOne(query, options);

    if (user) {
      // Now `user` will be a small object like `{ _id: ..., role: 'admin' }`
      res.status(200).send(user);
    } else {
      res.status(404).send({ message: "User not found" });
    }
  } catch (error) {
    console.error("Error fetching user role:", error);
    res.status(500).send({ message: "Internal server error" });
  }
});

export default router;
