import { collections } from "../Config/db.js";

const verifySeller = async (req, res, next) => {
  const userEmail = req.user?.email;

  if (!userEmail) {
    return res
      .status(403)
      .send({ message: "Forbidden: User email not found in token." });
  }

  try {
    const user = await collections.userCollection.findOne({ email: userEmail });

    if (!user || user.role !== "seller") {
      return res
        .status(403)
        .send({ message: "Forbidden: Access denied. Requires seller role." });
    }

    next(); // User is a seller, proceed
  } catch (error) {
    console.error("Error verifying seller role:", error);
    res
      .status(500)
      .send({ message: "Internal server error during role verification." });
  }
};

export default verifySeller;
