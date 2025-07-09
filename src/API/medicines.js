import { Router } from "express";
import { collections } from "../Config/db.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    let query = {};
    if (req.query.SellerEmail) {
      query = { SellerEmail: req.query.SellerEmail };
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

router.post("/", async (req, res) => {
  try {
    const medicineData = req.body;

    // TODO: Add middleware here to verify token and seller role

    // Generate a unique tracking ID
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

router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid medicine ID format." });
    }
    const filter = { _id: new ObjectId(id) };
    const updateDoc = {
      $set: updatedData,
    };
    const result = await collections.medicinesCollection.updateOne(
      filter,
      updateDoc
    );
    if (result.matchedCount === 0) {
      return res.status(404).send({ message: "Medicine not found" });
    }
    res
      .status(200)
      .send({ message: "Medicine updated successfully", ...result });
  } catch (error) {
    console.error("Error updating medicine:", error);
    res.status(500).send({ message: "Failed to update medicine" });
  }
});

export default router;
