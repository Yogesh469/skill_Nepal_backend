
import express from "express";
import connectDb from "./config/db.js";
import dotenv from "dotenv";
import Authroute from "./routes/AuthRoute.js";
import cors from "cors";
import cookieParser from "cookie-parser";
import roadrouter from "./routes/Roadmaproutes.js";
import Resumeanalrouter from "./routes/ResumeAnalroute.js";
import Interviewrouter from "./routes/InterviewRoute.js";
import payrouter from "./routes/PaymentRoute.js";

dotenv.config();

const app = express();

// Middleware
app.use(express.json());
app.use(cookieParser());

app.use(cors({
    origin: [
        "http://localhost:5173",
        "http://localhost:5174"
    ],
    credentials: true
}));

// Connect to MongoDB before handling requests
app.use(async (req, res, next) => {
    try {
        await connectDb();
        next();
    } catch (error) {
        console.error("Database connection failed:", error);

        res.status(500).json({
            message: "Database connection failed"
        });
    }
});

// Home route
app.get("/", (req, res) => {
    res.send("Hello, this is Skill Nepal AI Backend!");
});

// API routes
app.use("/Authapi", Authroute);
app.use("/roadmapapi", roadrouter);
app.use("/resumeanalapi", Resumeanalrouter);
app.use("/interviewapi", Interviewrouter);
app.use("/paymentapi", payrouter);

// Server
const PORT = process.env.PORT || 9000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
