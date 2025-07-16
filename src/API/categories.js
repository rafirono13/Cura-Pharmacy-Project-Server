import { Router } from "express";
import { collections } from "../Config/db.js";
import { ObjectId } from "mongodb";
import verifyToken from "../Middlewares/verifyToken.js";
import verifyAdmin from "../Middlewares/verifyAdmin.js";

const router = Router();

// GET Categories (Public) - No changes
router.get("/", async (req, res) => {
  try {
    const categories = await collections.categoriesCollection.find().toArray();
    res.status(200).send(categories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).send({ message: "Failed to fetch categories" });
  }
});

// POST a new category (Admin Only)
router.post("/", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const newCategory = req.body;
    if (!newCategory.name) {
      return res.status(400).send({ message: "Category name is required." });
    }
    const result = await collections.categoriesCollection.insertOne(
      newCategory
    );
    res.status(201).send(result);
  } catch (error) {
    console.error("Error adding categories:", error);
    res.status(500).send({ message: "Failed to add categories" });
  }
});

// DELETE category/:id (Admin Only)
router.delete("/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid ID format." });
    }
    const query = { _id: new ObjectId(id) };
    const result = await collections.categoriesCollection.deleteOne(query);
    if (result.deletedCount === 0) {
      return res.status(404).send({ message: "Category not found." });
    }
    res
      .status(200)
      .send({ message: "Category deleted successfully", ...result });
  } catch (error) {
    console.error("Error deleting category:", error);
    res.status(500).send({ message: "Failed to delete category" });
  }
});

export default router;
