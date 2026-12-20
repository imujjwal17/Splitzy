import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
  createExpense,
  getAllExpenses,
  getGroupExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
} from "../controllers/expenseController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getAllExpenses);

router.post("/", createExpense);

router.get("/group/:groupId", getGroupExpenses);

router.get("/:id", getExpenseById);

router.patch("/:id", updateExpense);

router.delete("/:id", deleteExpense);

export default router;
