import mongoose, { Schema } from "mongoose";

const MAX_AMOUNT_PAISE = 100_000_000;

const splitSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    amountPaise: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_AMOUNT_PAISE,
      validate: {
        validator: Number.isSafeInteger,
        message: "Split amount must be an integer",
      },
    },

    percentageBps: {
      type: Number,
      min: 0,
      max: 10000,
      validate: {
        validator: Number.isSafeInteger,
        message: "Percentage must use integer basis points",
      },
    },
  },
  { _id: false }
);

const expenseSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      max: MAX_AMOUNT_PAISE,
      validate: {
        validator: Number.isSafeInteger,
        message: "Expense amount must be an integer",
      },
    },

    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
      immutable: true,
    },

    paidBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    groupId: {
      type: Schema.Types.ObjectId,
      ref: "Group",
      required: true,
      immutable: true,
    },

    splitType: {
      type: String,
      enum: ["equal", "exact", "percentage"],
      required: true,
    },

    splits: {
      type: [splitSchema],
      required: true,
      validate: {
        validator: function (splits) {
          return (
            splits.length >= 1 &&
            splits.length <= 50 &&
            new Set(
              splits.map((split) => String(split.userId))
            ).size === splits.length
          );
        },
        message: "Expense must have 1 to 50 unique participants",
      },
    },

    expenseDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { timestamps: true,
    optimisticConcurrency: true,
   }
);

expenseSchema.pre("validate", function (next) {
  const total = this.splits.reduce(
    (sum, split) => sum + split.amountPaise,
    0
  );

  if (total !== this.amountPaise) {
    this.invalidate(
      "splits",
      "Individual shares must equal the total expense"
    );
  }

  if (this.splitType === "percentage") {
    const validPercentages = this.splits.every(
      (split) => Number.isSafeInteger(split.percentageBps)
    );

    const totalPercentage = this.splits.reduce(
      (sum, split) => sum + (split.percentageBps ?? 0),
      0
    );

    if (!validPercentages || totalPercentage !== 10000) {
      this.invalidate(
        "splits",
        "Percentages must add up to 100%"
      );
    }
  } else if (
    this.splits.some(
      (split) => split.percentageBps !== undefined
    )
  ) {
    this.invalidate(
      "splits",
      "Percentages are only allowed for percentage splits"
    );
  }

  next();
});

expenseSchema.index({
  groupId: 1,
  expenseDate: -1,
  _id: -1,
});

expenseSchema.index({ paidBy: 1 });
expenseSchema.index({ "splits.userId": 1 });

export const Expense = mongoose.model(
  "Expense",
  expenseSchema
);