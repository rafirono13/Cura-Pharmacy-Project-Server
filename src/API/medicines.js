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

// ---Get a sinle medicine by its ID ---
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid medicine ID format." });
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

// Patch a specific medicine by its ID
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
// Delete a specific medicine by it's ID
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid medicine ID format." });
    }
    const filter = { _id: new ObjectId(id) };
    const result = await collections.medicinesCollection.deleteOne(filter);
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
