import mongoose, {Schema} from "mongoose";


const notificationSchema = new Schema({
  recipient: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  sender: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  type: {
    type: String,
    enum: ['payment_reminder', 'group_invite', 'expense_update', 'settlement_request'],
    required: true
  },
  message: {
    type: String,
    required: true
  },
  read: { 
    type: Boolean, 
    default: false 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

export const Notification = mongoose.model("Notification", notificationSchema)