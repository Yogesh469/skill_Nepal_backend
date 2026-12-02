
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

// CORS configuration
const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:5174",
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

// Connect to MongoDB before handling requests
app.use(async (req, res, next) => {
    try {
        await connectDb();
        next();
    } catch (error) {
        console.error("Database connection failed:", error);

        return res.status(500).json({
            message: "Database connection failed"
        });
    }
});

// Home route
app.get("/", (req, res) => {
    res.status(200).send("Hello, this is Skill Nepal AI Backend!");
});

// API routes
app.use("/Authapi", Authroute);
app.use("/roadmapapi", roadrouter);
app.use("/resumeanalapi", Resumeanalrouter);
app.use("/interviewapi", Interviewrouter);
app.use("/paymentapi", payrouter);

// Start server locally only
if (!process.env.VERCEL) {
    const PORT = process.env.PORT || 9000;

    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}

// Export Express app for Vercel
export default app;
