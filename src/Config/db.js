import { MongoClient, ServerApiVersion } from "mongodb";

export const collections = {};

export async function connectDB() {
  try {
    const client = new MongoClient(process.env.MONGO_URI, {
      serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
      },
    });

    await client.connect();
    const database = client.db("Cura");

    // Data Base collections
    collections.userCollection = database.collection("users");
    collections.medicinesCollection = database.collection("medicines");
    collections.adsCollection = database.collection("ads");
    collections.paymentsCollection = database.collection("payments");
    collections.categoriesCollection = database.collection("categories");
    collections.cartCollection = database.collection("carts");
    console.log("✅ Successfully connected to MongoDB!");
  } catch (error) {
    console.error("❌ Error connecting to MongoDB:", error);
    throw error;
  }
}
