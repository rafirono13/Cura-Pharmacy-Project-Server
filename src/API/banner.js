import { Router } from "express";
import { collections } from "../Config/db.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const query = { isBanner: true };
    const banners = await collections.adsCollection.find(query).toArray();
    res.status(200).send(banners);
  } catch (error) {
    console.error("Error fetching banners:", error);
    res.status(500).send({ message: "Failed to fetch banners" });
  }
});

export default router;
