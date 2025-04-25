import dotenv from "dotenv";
import app from "./src/app.js";
import connectDB from "./src/db/index.js";

// Load environment variables from .env file
dotenv.config({ path: "./.env" });

const PORT = process.env.PORT || 8001;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`🚀 Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
    process.exit(1); // Exit with failure
  }
};

startServer();
