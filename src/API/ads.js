import { Router } from "express";
import { collections } from "../Config/db.js";
import { ObjectId } from "mongodb";

const router = Router();

// GET all advertisement requests (or filter by seller)
// An admin will call '/ads'
// A seller will call '/ads?sellerEmail=...'
router.get("/", async (req, res) => {
  try {
    let query = {};
    if (req.query.sellerEmail) {
      query = { sellerEmail: req.query.sellerEmail };
    }
    const ads = await collections.adsCollection.find(query).toArray();
    res.status(200).send(ads);
  } catch (error) {
    console.error("Error fetching ads:", error);
    res.status(500).send({ message: "Failed to fetch ads" });
  }
});

// POST a new advertisement request
router.post("/", async (req, res) => {
  try {
    const adRequestData = req.body;

    // Prevent duplicate ad requests for the same medicine
    const existingAd = await collections.adsCollection.findOne({
      medicineId: adRequestData.medicineId,
    });
    if (existingAd) {
      return res
        .status(409) // 409 Conflict
        .send({
          message: "An advertisement request for this medicine already exists.",
        });
    }

    const newAd = {
      ...adRequestData,
      isBanner: false, // This is controlled by the admin
      createdAt: new Date(),
    };

    const result = await collections.adsCollection.insertOne(newAd);
    res.status(201).send(result);
  } catch (error) {
    console.error("Error submitting ad request:", error);
    res.status(500).send({ message: "Failed to submit ad request" });
  }
});

export default router;
