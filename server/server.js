import activityRoutes from "./src/routes/activityRoutes.js";
import dotenv from "dotenv";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import csrfProtection from "./src/middleware/csrfProtection.js";
import { createProxyAuthentication } from "./src/middleware/proxyAuthentication.js";
import { AuthSession } from "./src/models/authSessionModel.js";
import { assertJwtSecret } from "./src/utils/jwt.js";
import { assertProductionConfig } from "./src/utils/productionConfig.js";
import cors from "cors";

import connectDB from "./src/db/index.js";

import authRoutes from "./src/routes/authRoutes.js";
import friendRoutes from "./src/routes/friendRoutes.js";
import groupRoutes from "./src/routes/groupRoutes.js";
import expenseRoutes from "./src/routes/expenseRoutes.js";
import balanceRoutes from "./src/routes/balanceRoutes.js";
import settlementRoutes from "./src/routes/settlementRoutes.js";

import { Friendship } from "./src/models/friendshipModel.js";
import { Group } from "./src/models/groupModel.js";
import { Expense } from "./src/models/expenseModel.js";
import { Settlement } from "./src/models/settlementModel.js";
import { Activity } from "./src/models/activityModel.js";

dotenv.config();

const app = express();

app.disable("x-powered-by");

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        frameAncestors: ["'none'"],
        upgradeInsecureRequests:
          process.env.NODE_ENV === "production" ? [] : null,
      },
    },
    xFrameOptions: {
      action: "deny",
    },
    strictTransportSecurity:
      process.env.NODE_ENV === "production"
        ? {
            maxAge: 31536000,
            includeSubDomains: false,
          }
        : false,
  })
);

const PORT = Number(process.env.PORT || 8001);

app.use(
  cors({
    origin:
      process.env.CLIENT_URL ||
      "http://localhost:3000",
    credentials: true,
  })
);

app.use(cookieParser());

app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

app.use("/api", createProxyAuthentication());

app.use("/api", csrfProtection);

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/friends", friendRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/balances", balanceRoutes);
app.use("/api/settlements", settlementRoutes);
app.use("/api/activity", activityRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Splitzy API is running",
  });
});

async function startServer() {
  try {
    assertJwtSecret();
    assertProductionConfig();

    await connectDB();

    await Friendship.createIndexes();
    await Group.createIndexes();
    await Expense.createIndexes();
    await Settlement.createIndexes();
    await Activity.createCollection();
    await Activity.createIndexes();
    await AuthSession.createIndexes();

    app.listen(PORT, process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1", () => {
      console.log(
        `Server running on http://localhost:${PORT}`
      );

      console.log("Connected to MongoDB");
      console.log("Friends API ready");
      console.log("Groups API ready");
      console.log("Expenses API ready");
      console.log("Balances API ready");
      console.log("Settlements API ready");
      console.log("Activity logging ready");
    });
  } catch (error) {
    console.error(
      "Server startup failed:",
      error.message
    );

    process.exit(1);
  }
}

startServer();


