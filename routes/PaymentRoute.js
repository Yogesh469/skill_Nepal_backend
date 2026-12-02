    import express from "express";
    import { initiatePayment, verifyPayment } from "../controller/paymentController.js";
    import { verifyToken } from "../controller/Authcontroller.js";

    const payrouter = express.Router();


    payrouter.post("/initiate", verifyToken, initiatePayment);
    payrouter.post("/verify", verifyToken, verifyPayment);

    export default payrouter;