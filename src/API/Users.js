import { Router } from "express";
import { collections } from "../Config/db.js";
import { ObjectId } from "mongodb";
import verifyToken from "../Middlewares/verifyToken.js";
import verifyAdmin from "../Middlewares/verifyAdmin.js";

const router = Router();

// GET all users (Admin Only)
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const users = await collections.userCollection.find().toArray();
    res.status(200).send(users);
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch users" });
  }
});

// PATCH to update a user's role (Admin Only)
router.patch("/:id/role", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!ObjectId.isValid(id))
      return res.status(400).send({ message: "Invalid user ID format." });
    if (!["user", "seller", "admin"].includes(role))
      return res.status(400).send({ message: "Invalid role specified." });

    const filter = { _id: new ObjectId(id) };
    const updateDoc = { $set: { role: role } };
    const result = await collections.userCollection.updateOne(
      filter,
      updateDoc
    );

    if (result.matchedCount === 0)
      return res.status(404).send({ message: "User not found." });
    res.status(200).send({ message: "User role updated", ...result });
  } catch (error) {
    res.status(500).send({ message: "Failed to update user role" });
  }
});

// PATCH route to update a user's own profile (Logged-in User)
router.patch("/profile/:email", verifyToken, async (req, res) => {
  try {
    const { email } = req.params;
    const { username, photoURL } = req.body;

    // Security check: Ensure the logged-in user can only update their own profile
    if (req.user.email !== email) {
      return res
        .status(403)
        .send({ message: "Forbidden: You can only update your own profile." });
    }

    if (!username || !photoURL) {
      return res
        .status(400)
        .send({ message: "Username and photoURL are required." });
    }

    const filter = { email: email };
    const updateDoc = {
      $set: {
        username: username,
        photoURL: photoURL,
      },
    };
    const result = await collections.userCollection.updateOne(
      filter,
      updateDoc
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({ message: "User not found." });
    }
    res.status(200).send({ message: "User profile updated in DB", ...result });
  } catch (error) {
    console.error("Error updating user profile in DB:", error);
    res.status(500).send({ message: "Failed to update user profile in DB" });
  }
});

// POST a new user (Public) - No changes, remains public for registration
router.post("/", async (req, res) => {
  try {
    const user = req.body;
    const query = { email: user.email };
    const existingUser = await collections.userCollection.findOne(query);
    if (existingUser)
      return res.send({ message: "User already exists", insertedId: null });

    const result = await collections.userCollection.insertOne(user);
    res.status(201).send(result);
  } catch (error) {
    res.status(500).send(error.message);
  }
});

// GET a user's role by email (Logged-in User, for self)
router.get("/:email", verifyToken, async (req, res) => {
  try {
    const email = req.params.email;

    // Security check: Ensure the token's email matches the requested email
    if (req.user.email !== email) {
      return res
        .status(403)
        .send({ message: "Forbidden: You can only access your own role." });
    }

    const query = { email: email };
    // The projection is removed to send the whole user object, as the original code implies.
    // If you only need the role, you can add back: const options = { projection: { role: 1 } };
    const user = await collections.userCollection.findOne(query);

    if (user) return res.status(200).send(user);
    res.status(404).send({ message: "User not found" });
  } catch (error) {
    res.status(500).send({ message: "Internal server error" });
  }
});

export default router;
