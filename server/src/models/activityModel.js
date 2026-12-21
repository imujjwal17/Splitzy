import mongoose, { Schema } from "mongoose";

export const ACTIVITY_TYPES = {
  expense_added: "expenses",
  expense_edited: "expenses",
  expense_deleted: "expenses",

  payment_settled: "payments",
  payment_reversed: "payments",

  group_created: "groups",
  group_updated: "groups",
  members_added: "groups",

  friend_request_sent: "friends",
  friend_request_accepted: "friends",
  friend_request_declined: "friends",
  friend_request_cancelled: "friends",
};

const activitySchema = new Schema(
  {
    actor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    group: {
      type: Schema.Types.ObjectId,
      ref: "Group",
      default: null,
      immutable: true,
    },

    audience: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
      ],
      required: true,
      immutable: true,
      validate: {
        validator(value) {
          return (
            Array.isArray(value) &&
            value.length >= 1 &&
            value.length <= 50 &&
            new Set(value.map(String)).size === value.length
          );
        },
        message: "Invalid activity audience",
      },
    },

    category: {
      type: String,
      enum: ["expenses", "payments", "groups", "friends"],
      required: true,
      immutable: true,
    },

    actionType: {
      type: String,
      enum: Object.keys(ACTIVITY_TYPES),
      required: true,
      immutable: true,
    },

    entityId: {
      type: Schema.Types.ObjectId,
      required: true,
      immutable: true,
    },

    entityTitle: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
      immutable: true,
    },

    groupName: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "",
      immutable: true,
    },

    targetUsers: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "User",
        },
      ],
      default: [],
      immutable: true,
    },

    amountPaise: {
      type: Number,
      default: null,
      min: 1,
      max: 100000000,
      immutable: true,
      validate: {
        validator(value) {
          return (
            value === null ||
            Number.isSafeInteger(value)
          );
        },
        message: "Amount must be stored in integer paise",
      },
    },

    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  {
    versionKey: false,
  }
);

activitySchema.pre("validate", function () {
  if (ACTIVITY_TYPES[this.actionType] !== this.category) {
    this.invalidate(
      "category",
      "Category does not match activity type"
    );
  }

  const audience = (this.audience ?? []).map(String);

  if (!audience.includes(String(this.actor))) {
    this.invalidate(
      "audience",
      "Activity audience must include the actor"
    );
  }

  if (this.category !== "friends" && !this.group) {
    this.invalidate(
      "group",
      "Group is required for this activity"
    );
  }

  if (this.category === "friends" && this.group) {
    this.invalidate(
      "group",
      "Friend activities cannot belong to a group"
    );
  }

  if (
    ["expenses", "payments"].includes(this.category) &&
    this.amountPaise === null
  ) {
    this.invalidate(
      "amountPaise",
      "Financial activity requires an amount"
    );
  }

  if (
    ["groups", "friends"].includes(this.category) &&
    this.amountPaise !== null
  ) {
    this.invalidate(
      "amountPaise",
      "Non-financial activity cannot have an amount"
    );
  }
});

activitySchema.index({
  audience: 1,
  createdAt: -1,
  _id: -1,
});

activitySchema.index({
  audience: 1,
  category: 1,
  createdAt: -1,
  _id: -1,
});

activitySchema.index({
  group: 1,
  createdAt: -1,
});

export const Activity = mongoose.model(
  "Activity",
  activitySchema
);
