import mongoose, { Schema } from "mongoose";

const groupSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 250,
      default: "",
    },

    category: {
      type: String,
      enum: [
        "travel",
        "home",
        "friends",
        "food",
        "couple",
        "other",
      ],
      default: "other",
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    financialVersion: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },

    members: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
      ],
      default: [],
      validate: {
        validator: function (members) {
          return (
            members.length >= 1 &&
            members.length <= 50 &&
            new Set(members.map(String)).size ===
              members.length
          );
        },
        message: "A group must have 1 to 50 unique members",
      },
    },
  },
  { timestamps: true }
);

groupSchema.pre("validate", function (next) {
  if (this.createdBy) {
    const members = new Set(this.members.map(String));

    members.add(String(this.createdBy));

    this.members = [...members];
  }

  next();
});

groupSchema.index({ members: 1, updatedAt: -1 });
groupSchema.index({ createdBy: 1 });

export const Group = mongoose.model("Group", groupSchema);
