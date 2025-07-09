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

export default router;
