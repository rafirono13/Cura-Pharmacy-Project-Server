import { collections } from "../Config/db.js";

const verifyAdmin = async (req, res, next) => {
  const userEmail = req.user?.email;

  if (!userEmail) {
    return res
      .status(403)
      .send({ message: "Forbidden: User email not found in token." });
  }

  try {
    const user = await collections.userCollection.findOne({ email: userEmail });

    if (!user || user.role !== "admin") {
      return res
        .status(403)
        .send({ message: "Forbidden: Access denied. Requires admin role." });
    }

    next();
  } catch (error) {
    console.error("Error verifying admin role:", error);
    res
      .status(500)
      .send({ message: "Internal server error during role verification." });
  }
};

export default verifyAdmin;
