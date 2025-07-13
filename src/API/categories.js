import { Router } from "express";
import { collections } from "../Config/db.js";

const router = Router();

// get Categories publi route to fetch all the categoris for the dropdowns
router.get("/", async (req, res) => {
  try {
    const categories = await collections.categoriesCollection.find().toArray();
    res.status(200).send(categories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).send({ message: "Failed to fetch categories" });
  }
});

// POST a new category admin-only route

router.post("/", async (req, res) => {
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
