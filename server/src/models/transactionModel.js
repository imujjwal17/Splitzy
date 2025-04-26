import mongoose, {Schema} from "mongoose";

const transactionSchema = new Schema(
    {
        id: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        fromUserId: {
           type: mongoose.Schema.Types.ObjectId,
           ref: 'User'
        },
        toUserId: {
           type: mongoose.Schema.Types.ObjectId,
           ref: 'User'
        },
        amount:{

        },
        groupId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Group'
        },
        status: {
        }, 
    },
    { timestamps: true}
)

       
export const Transaction = mongoose.model("Transaction", transactionSchema)