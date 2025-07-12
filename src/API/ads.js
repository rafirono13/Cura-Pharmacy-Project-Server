import { Router } from "express";
import { collections } from "../Config/db.js";
import { ObjectId } from "mongodb";

const router = Router();

// Get Banners Public endpoints and approved by admin
router.get("/banners", async (req, res) => {
  try {
    const query = { isBanner: true };
    const banners = await collections.adsCollection.find(query).toArray();
    res.status(200).send(banners);
  } catch {
    console.error("Error fetching banners:", error);
    res.status(500).send({ message: "Failed to fetch banners" });
  }
});

// GET all advertisement requests (or filter by seller)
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
    const existingAd = await collections.adsCollection.findOne({
      medicineId: adRequestData.medicineId,
    });
    if (existingAd) {
      return res.status(409).send({
        message: "An advertisement request for this medicine already exists.",
      });
    }
    const newAd = {
      ...adRequestData,
      isBanner: false,
      createdAt: new Date(),
    };
    const result = await collections.adsCollection.insertOne(newAd);
    res.status(201).send(result);
  } catch (error) {
    console.error("Error submitting ad request:", error);
    res.status(500).send({ message: "Failed to submit ad request" });
  }
});

// PATCH route to toggle the isBanner status
router.patch("/:id/toggle", async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid ad ID format." });
    }

    const filter = { _id: new ObjectId(id) };

    // find the ad to get its current isBanner status
    const ad = await collections.adsCollection.findOne(filter);
    if (!ad) {
      return res.status(404).send({ message: "Advertisement not found." });
    }

    // Toggle the boolean value
    const newStatus = !ad.isBanner;
    const updateDoc = {
      $set: { isBanner: newStatus },
    };

    const result = await collections.adsCollection.updateOne(filter, updateDoc);
    res.status(200).send({ message: "Banner status updated", ...result });
  } catch (error) {
    console.error("Error toggling banner status:", error);
    res.status(500).send({ message: "Failed to toggle banner status" });
  }
});

export default router;
