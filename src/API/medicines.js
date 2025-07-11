import { Router } from "express";
import { collections } from "../Config/db.js";
import { ObjectId } from "mongodb";

const router = Router();

// GET all medicines or filter by seller
router.get("/", async (req, res) => {
  try {
    let query = {};
    if (req.query.sellerEmail) {
      query = { sellerEmail: req.query.sellerEmail };
    }
    const medicines = await collections.medicinesCollection
      .find(query)
      .toArray();
    res.status(200).send(medicines);
  } catch (error) {
    console.error("Error fetching medicines:", error);
    res.status(500).send({ message: "Failed to fetch medicines" });
  }
});

// GET a single medicine by its ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid ID format." });
    }
    const query = { _id: new ObjectId(id) };
    const medicine = await collections.medicinesCollection.findOne(query);
    if (!medicine) {
      return res.status(404).send({ message: "Medicine not found." });
    }
    res.status(200).send(medicine);
  } catch (error) {
    console.error("Error fetching single medicine:", error);
    res.status(500).send({ message: "Failed to fetch medicine" });
  }
});

// POST a new medicine
router.post("/", async (req, res) => {
  try {
    const medicineData = req.body;
    const trackingId = `CURA-MED-${Date.now()}`;
    const newMedicine = {
      ...medicineData,
      isAdvertised: false,
      createdAt: new Date(),
      trackingId: trackingId,
    };
    const result = await collections.medicinesCollection.insertOne(newMedicine);
    res.status(201).send(result);
  } catch (error) {
    console.error("Error saving medicine:", error);
    res.status(500).send({ message: "Failed to save medicine" });
  }
});

// PATCH (update) a medicine
router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updatedData = req.body;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid ID format." });
    }

    delete updatedData._id;

    const filter = { _id: new ObjectId(id) };
    const updateDoc = { $set: updatedData };
    const result = await collections.medicinesCollection.updateOne(
      filter,
      updateDoc
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({ message: "Medicine not found." });
    }
    res
      .status(200)
      .send({ message: "Medicine updated successfully", ...result });
  } catch (error) {
    console.error("--- UPDATE MEDICINE FAILED ---", error);
    res.status(500).send({ message: "Failed to update medicine" });
  }
});

// DELETE a medicine
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid ID format." });
    }
    const query = { _id: new ObjectId(id) };
    const result = await collections.medicinesCollection.deleteOne(query);
    if (result.deletedCount === 0) {
      return res.status(404).send({ message: "Medicine not found." });
    }
    res
      .status(200)
      .send({ message: "Medicine deleted successfully", ...result });
  } catch (error) {
    console.error("Error deleting medicine:", error);
    res.status(500).send({ message: "Failed to delete medicine" });
  }
});

export default router;
