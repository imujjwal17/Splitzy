import mongoose, {Schema} from "mongoose";

const groupSchema = new Schema(
    {
        id: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        fullname: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId, 
            ref: 'User'
        },
        members:[
            { 
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User' 
        }],
    },
    { timestamps: true}
)

export const Group = mongoose.model("Group", groupSchema)