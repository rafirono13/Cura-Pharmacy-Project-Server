import { Router } from "express";
import { collections } from "../Config/db.js";
import { ObjectId } from "mongodb";
import verifyToken from "../Middlewares/verifyToken.js";
import verifyAdmin from "../Middlewares/verifyAdmin.js";
import verifySeller from "../Middlewares/verifySeller.js";

const router = Router();

// GET all medicines (Public) - this is for the public shop
router.get("/", async (req, res) => {
  try {
    const {
      search,
      sort,
      category,
      sellerEmail,
      page = 1,
      limit = 10,
    } = req.query;
    let query = {};
    if (sellerEmail) query.sellerEmail = sellerEmail;
    if (category) query.category = category;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { genericName: { $regex: search, $options: "i" } },
        { company: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ];
    }
    let sortOptions = {};
    if (sort === "asc") sortOptions.price = 1;
    else if (sort === "desc") sortOptions.price = -1;
    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;
    const medicines = await collections.medicinesCollection
      .find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNumber)
      .toArray();
    const totalMedicines = await collections.medicinesCollection.countDocuments(
      query
    );
    res.status(200).send({
      medicines,
      totalMedicines,
      totalPages: Math.ceil(totalMedicines / limitNumber),
      currentPage: pageNumber,
    });
  } catch (error) {
    console.error("Error fetching medicines:", error);
    res.status(500).send({ message: "Failed to fetch medicines" });
  }
});

// GET a single medicine by its ID (Public) - No changes
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id))
      return res.status(400).send({ message: "Invalid ID format." });
    const query = { _id: new ObjectId(id) };
    const medicine = await collections.medicinesCollection.findOne(query);
    if (!medicine)
      return res.status(404).send({ message: "Medicine not found." });
    res.status(200).send(medicine);
  } catch (error) {
    console.error("Error fetching single medicine:", error);
    res.status(500).send({ message: "Failed to fetch medicine" });
  }
});

// POST a new medicine (Seller Only)
router.post("/", verifyToken, verifySeller, async (req, res) => {
  try {
    const medicineData = req.body;
    // Ensure the seller email from the token matches the one in the body
    if (req.user.email !== medicineData.sellerEmail) {
      return res.status(403).send({
        message: "Forbidden: You can only add medicines for yourself.",
      });
    }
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

// PATCH (update) a medicine (Seller Only, for their own medicine)
router.patch("/:id", verifyToken, verifySeller, async (req, res) => {
  try {
    const { id } = req.params;
    const updatedData = req.body;
    if (!ObjectId.isValid(id))
      return res.status(400).send({ message: "Invalid ID format." });

    // Security Check: Ensure the seller owns this medicine
    const medicineToUpdate = await collections.medicinesCollection.findOne({
      _id: new ObjectId(id),
    });
    if (medicineToUpdate?.sellerEmail !== req.user.email) {
      return res
        .status(403)
        .send({ message: "Forbidden: You do not own this medicine." });
    }

    delete updatedData._id;
    const filter = { _id: new ObjectId(id) };
    const updateDoc = { $set: updatedData };
    const result = await collections.medicinesCollection.updateOne(
      filter,
      updateDoc
    );
    if (result.matchedCount === 0)
      return res.status(404).send({ message: "Medicine not found." });
    res
      .status(200)
      .send({ message: "Medicine updated successfully", ...result });
  } catch (error) {
    console.error("--- UPDATE MEDICINE FAILED ---", error);
    res.status(500).send({ message: "Failed to update medicine" });
  }
});

// DELETE a medicine (Admin Only)
router.delete("/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id))
      return res.status(400).send({ message: "Invalid ID format." });
    const query = { _id: new ObjectId(id) };
    const result = await collections.medicinesCollection.deleteOne(query);
    if (result.deletedCount === 0)
      return res.status(404).send({ message: "Medicine not found." });
    res
      .status(200)
      .send({ message: "Medicine deleted successfully", ...result });
  } catch (error) {
    console.error("Error deleting medicine:", error);
    res.status(500).send({ message: "Failed to delete medicine" });
  }
});

export default router;
