
import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user"
        },

        subscription: {
            plan: {
                type: String,
                enum: ["Free", "Pro", "Premium"],
                default: "Free"
            },

            billingcycle: {
                type: String,
                enum: ["Monthly", "Yearly"],
                default: null
            },

            status: {
                type: String,
                enum: ["Active", "Expired"],
                default: "Active"
            },

            startDate: {
                type: Date,
                default: Date.now
            },

            endDate: {
                type: Date,
                default: null
            }
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model("User", UserSchema);

export default User;
