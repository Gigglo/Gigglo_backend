import express from "express";
import { errorhandler } from "./middlewares/error";
import { logger } from "./middlewares/logger";
import jobrouter from "./routes/routes";
import { AppError } from "./utils/apperror";
import { env } from "./config/env";
import authRouter from "./routes/authRoutes";
import cookieParser from "cookie-parser";
import "./config/redis";


import * as JobRepository from "./repositories/repositorie";



const app = express();



export async function claimjob(id: number) {
    const claimed = await JobRepository.claimJob(id);

    if (!claimed) {
        throw new AppError(
            "Job does not exist or is no longer open",
            409
        );
    }
}

// Global middleware
app.use(logger);
app.use(express.json())
app.use(cookieParser());
app.use("/api/auth", authRouter);
app.use("/api/login", authRouter);

// Health endpoint
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Server is healthy"
    });
});

// Job routes
app.use("/api/jobs", jobrouter);

app.use((req, res, next) => {
    next(new AppError("Route not found", 404));
});

// Centralized error handler
app.use(errorhandler);

// Start server
app.listen(env.PORT, () => {
    console.log(`Server running on port ${env.PORT}`);
});