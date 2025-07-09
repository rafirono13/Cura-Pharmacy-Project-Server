import "dotenv/config";
import { initializeServer } from "./app.js";
import { connectDB } from "./Config/db.js";

const port = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    const app = await initializeServer();
    app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });
  } catch (error) {
    console.error("Error starting the server:", error);
    process.exit(1);
  }
}

startServer();
