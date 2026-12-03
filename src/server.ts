import express from "express";
import { errorhandler } from "./middlewares/error";
import { logger } from "./middlewares/logger";
import jobrouter from "./routes/routes";
import { AppError } from "./utils/apperror";
import { env } from "./config/env";
import authRouter from "./routes/authRoutes";
import notificationRouter from "./routes/notification";
import cookieParser from "cookie-parser";
import "./config/redis";
import { createServer } from "node:http";
import { initializeSocket } from "./config/socket";
import healthRouter from "./routes/health.routes";




import * as JobRepository from "./repositories/repositorie";
import { drainMiddleware } from "./middlewares/drain";
import { instanceMiddleware } from "./middlewares/instance";
import { concurrencyLimit } from "./middlewares/concurrency";



const app = express();
const server = createServer(app);


app.use("/health", healthRouter);
app.use(drainMiddleware);
app.use(instanceMiddleware);
app.use(concurrencyLimit(200));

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

// Notification routes
app.use("/api/notifications", notificationRouter);

app.use((req, res, next) => {
    next(new AppError("Route not found", 404));
});

// Centralized error handler
app.use(errorhandler);

// Start server
async function start() {
    await initializeSocket(server);

    server.listen(env.PORT, () => {
        console.log(
            `Server running on ${env.PORT}`
        );
    });
}

start().catch(error => {
    console.error("Server startup failed:", error);
    process.exit(1);
});