import dotenv from "dotenv";
dotenv.config(); // Load environment variables first

import app from "./src/app.js";
import connectDB from "./src/db/index.js";
import authRoutes from "./src/routes/authRoutes.js";

const PORT = process.env.PORT || 8001;

const startServer = async () => {
  try {
    await connectDB();
    app.use("/api/auth", authRoutes);
    app.listen(PORT, () => {
      console.log(`🚀 Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
    process.exit(1); // Exit with failure
  }
};

startServer();
