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

        },
        toUserId: {

        },
        amount:{

        },
        groupId: {

        },
        status: {
        }, 
    },
    { timestamps: true}
)

       
export const Transaction = mongoose.model("Transaction", transactionSchema)