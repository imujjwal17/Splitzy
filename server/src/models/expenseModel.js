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

        },
        groupId: {

        },
        splitBetween: {

        },
        splitType: {

        },
        splits: [
            {}
        ],
    },
    { timestamps: true}
)

export const Expense = mongoose.model("Expense", expenseSchema)