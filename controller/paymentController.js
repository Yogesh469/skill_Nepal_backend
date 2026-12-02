
import crypto from "crypto";
import Payment from "../models/PaymentSchema.js";
import User from "../models/UserSchema.js";
import axios from "axios";

// 1. INITIATE KHALTI PAYMENT

export const initiatePayment = async (req, res) => {
    try {
        const { plan, billingcycle } = req.body;

        // Backend plan prices in NPR
        const planPrices = {
            Pro: {
                Monthly: 449,
                Yearly: 4490
            },
            Premium: {
                Monthly: 999,
                Yearly: 9990
            }
        };

        // Validate plan and billing cycle
        if (!planPrices[plan] || !planPrices[plan][billingcycle]) {
            return res.status(400).json({
                message: "Invalid subscription plan or billing cycle"
            });
        }

        // Get logged-in user ID
        const userId = req.user._id || req.user.id;

        // Generate unique purchase order ID
        const purchaseOrderId = `SKILL-${crypto.randomUUID()}`;

        // Khalti requires amount in paisa
        const amount = planPrices[plan][billingcycle] * 100;

        // Save pending payment
        const payment = await Payment.create({
            userId,
            plan,
            amount,
            purchaseOrderId,
            billingcycle,
            status: "Pending"
        });

        // Prepare Khalti payment request
        const paymentData = {
            return_url: `${process.env.FRONTEND_URL}/payment/verify`,
            website_url: process.env.FRONTEND_URL,
            amount,
            purchase_order_id: purchaseOrderId,
            purchase_order_name: `SkillNepal ${plan} Plan`
        };

        // Send request to Khalti
        const khaltiResponse = await axios.post(
            `${process.env.KHALTI_BASE_URL}epayment/initiate/`,
            paymentData,
            {
                headers: {
                    Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
                    "Content-Type": "application/json"
                }
            }
        );

        // Save Khalti pidx
        payment.pidx = khaltiResponse.data.pidx;
        await payment.save();

        return res.status(200).json({
            message: "Payment initiated successfully",
            payment_url: khaltiResponse.data.payment_url,
            pidx: payment.pidx,
            purchaseOrderId
        });

    } catch (error) {
        console.error(
            "Payment initiation error:",
            error.response?.data || error.message
        );

        return res.status(500).json({
            message: "Failed to initiate payment",
            error: error.response?.data || error.message
        });
    }
};


// 2. VERIFY PAYMENT AND ACTIVATE SUBSCRIPTION

export const verifyPayment = async (req, res) => {
    try {
        const { pidx } = req.body;

        // Validate pidx
        if (!pidx) {
            return res.status(400).json({
                message: "Payment ID is required"
            });
        }

        // Get logged-in user ID
        const userId = req.user._id || req.user.id;

        // Find payment belonging to this user
        const payment = await Payment.findOne({
            pidx,
            userId
        });

        if (!payment) {
            return res.status(404).json({
                message: "Payment record not found"
            });
        }

        // Prevent processing an already completed payment again
        if (payment.status === "Completed") {
            return res.status(200).json({
                message: "Payment already verified",
                status: "Completed",
                subscription: {
                    plan: payment.plan,
                    billingcycle: payment.billingcycle
                }
            });
        }

        // Verify payment directly with Khalti
        const khaltiResponse = await axios.post(
            `${process.env.KHALTI_BASE_URL}epayment/lookup/`,
            {
                pidx
            },
            {
                headers: {
                    Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
                    "Content-Type": "application/json"
                }
            }
        );

        const khaltiData = khaltiResponse.data;

        // Verify PIDX
        if (khaltiData.pidx !== payment.pidx) {
            return res.status(400).json({
                message: "Payment ID does not match"
            });
        }

        // Verify payment amount
        if (
            Number(khaltiData.total_amount) !== Number(payment.amount)
        ) {
            return res.status(400).json({
                message: "Payment amount does not match"
            });
        }

        // Check Khalti payment status
        if (khaltiData.status !== "Completed") {

            if (
                khaltiData.status === "Expired" ||
                khaltiData.status === "User canceled" ||
                khaltiData.status === "Refunded"
            ) {
                payment.status = "Cancelled";
                await payment.save();
            }

            return res.status(400).json({
                message: "Payment is not completed",
                status: khaltiData.status
            });
        }

        // Calculate subscription dates
        const startDate = new Date();
        const endDate = new Date();

        if (payment.billingcycle === "Monthly") {
            endDate.setMonth(endDate.getMonth() + 1);
        } else {
            endDate.setFullYear(endDate.getFullYear() + 1);
        }

        // Activate user subscription
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            {
                $set: {
                    "subscription.plan": payment.plan,
                    "subscription.billingcycle": payment.billingcycle,
                    "subscription.status": "Active",
                    "subscription.startDate": startDate,
                    "subscription.endDate": endDate
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // Update payment record
        payment.status = "Completed";
        payment.transactionId = khaltiData.transaction_id;

        await payment.save();

        return res.status(200).json({
            message: "Payment verified and subscription activated successfully",
            status: "Completed",
            subscription: updatedUser.subscription
        });

    } catch (error) {
        console.error(
            "Payment verification error:",
            error.response?.data || error.message
        );

        return res.status(500).json({
            message: "Payment verification failed",
            error: error.response?.data || error.message
        });
    }
};
