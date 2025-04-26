import mongoose, {Schema} from "mongoose";

const expenseSchema = new Schema(
    {
        id: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },  
        title: {

        },
        amount: {

        },
        paidBy: {
           type: mongoose.Schema.Types.ObjectId,
           ref: 'User'
        },
        groupId: {
           type: mongoose.Schema.Types.ObjectId, 
           ref: 'Group'
        },
        splitBetween:[{ 
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User' 
        }],
        splitType: {

        },
        splits: [
            {
                userId: { 
                type: mongoose.Schema.Types.ObjectId, 
                ref: 'User' 
            },
            amountOwed: Number
        }
        ],
    },
    { timestamps: true}
)

export const Expense = mongoose.model("Expense", expenseSchema)