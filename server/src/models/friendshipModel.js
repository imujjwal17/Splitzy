import mongoose, { Schema } from "mongoose";

const friendshipSchema = new Schema(
  {
    requester: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    pairKey: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "declined"],
      default: "pending",
    },

    respondedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

friendshipSchema.index({ requester: 1, status: 1 });
friendshipSchema.index({ recipient: 1, status: 1 });

friendshipSchema.pre("validate", function (next) {
  if (this.requester && this.recipient) {
    const requesterId = this.requester.toString();
    const recipientId = this.recipient.toString();

    if (requesterId === recipientId) {
      return next(
        new Error("You cannot add yourself as a friend.")
      );
    }

    this.pairKey = [requesterId, recipientId]
      .sort()
      .join(":");
  }

  next();
});

export const Friendship = mongoose.model(
  "Friendship",
  friendshipSchema
);