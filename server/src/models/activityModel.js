import mongoose, {Schema} from "mongoose";

const activitySchema = new Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  group: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Group', 
    required: true 
  },
  actionType: {
    type: String,
    enum: ['expense_added', 'expense_edited', 'expense_deleted', 'user_joined', 'user_left', 'payment_settled'],
    required: true
  },
  description: {
    type: String,
    required: true
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

export const Activity = mongoose.model("Activity", activitySchema)
