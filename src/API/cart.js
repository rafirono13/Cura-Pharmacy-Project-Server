import { Router } from "express";

const router = Router();
// Get cart for a specific user
router.get("/email", async (req, res) => {
  try {
    const { email } = req.query;
    const cart = 
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch cart", error });
  }
});
