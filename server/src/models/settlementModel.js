import mongoose, { Schema } from "mongoose";

const settlementSchema = new Schema(
  {
    groupId: {
      type: Schema.Types.ObjectId,
      ref: "Group",
      required: true,
      immutable: true,
    },

    fromUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    toUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    amountPaise: {
      type: Number,
      required: true,
      immutable: true,
      min: 1,
      max: 100000000,
      validate: {
        validator: Number.isSafeInteger,
        message: "Amount must be an integer in paise",
      },
    },

    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
      required: true,
      immutable: true,
    },

    note: {
      type: String,
      trim: true,
      maxlength: 250,
      default: "",
      immutable: true,
    },

    paymentDate: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    idempotencyKey: {
      type: String,
      required: true,
      immutable: true,
      trim: true,
      minlength: 16,
      maxlength: 100,
    },

    status: {
      type: String,
      enum: ["recorded", "reversed"],
      default: "recorded",
      required: true,
    },

    reversedAt: {
      type: Date,
      default: null,
    },

    reversedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  }
);

settlementSchema.pre("validate", function () {
  if (
    this.fromUserId &&
    this.toUserId &&
    String(this.fromUserId) === String(this.toUserId)
  ) {
    this.invalidate(
      "toUserId",
      "Cannot settle a payment with yourself"
    );
  }

  if (
    this.createdBy &&
    this.fromUserId &&
    String(this.createdBy) !== String(this.fromUserId)
  ) {
    this.invalidate(
      "createdBy",
      "Only the payer can record a settlement"
    );
  }

  if (
    this.status === "reversed" &&
    (!this.reversedAt || !this.reversedBy)
  ) {
    this.invalidate(
      "status",
      "Reversal information is required"
    );
  }
});

settlementSchema.index({
  groupId: 1,
  status: 1,
  paymentDate: -1,
});

settlementSchema.index({
  createdBy: 1,
  idempotencyKey: 1,
}, {
  unique: true,
});

settlementSchema.index({ fromUserId: 1 });
settlementSchema.index({ toUserId: 1 });

export const Settlement = mongoose.model(
  "Settlement",
  settlementSchema
);
