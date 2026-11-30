import { Worker, UnrecoverableError } from "bullmq";
import { createWorkerConnection } from "../config/queue";
import { createWelcomeNotification } from "../repositories/notification";
import { prisma } from "../config/database";
import { redis } from "../config/redis";
import { emitDistributedToUser }
    from "../realtime/distributedEmitter";

const connection = createWorkerConnection();

const worker = new Worker<{ userId: number }>(
    "notifications",

    async job => {
        if (job.name !== "welcome-notification") {
            throw new UnrecoverableError("Unknown job");
        }

        if (
            !Number.isSafeInteger(job.data.userId) ||
            job.data.userId <= 0
        ) {
            throw new UnrecoverableError("Invalid user ID");
        }

        const result = await createWelcomeNotification(
            job.data.userId
        );

        if (result.duplicate) {
            console.log("Duplicate notification skipped");

            return { duplicate: true };
        }

        emitDistributedToUser(
            job.data.userId,
            "notification:new",
            result.notification
        );

        console.log("Notification created");

        return {
            duplicate: false,
            notificationId: result.notification.id
        };
    },

    {
        connection,
        concurrency: 5
    }
);

worker.on("error", error => {
    console.error("Worker error:", error.message);
});

worker.on("failed", (job, error) => {
    console.error("Job failed:", job?.id, error.message);
});

let shuttingDown = false;

async function shutdown() {
    if (shuttingDown) return;
    shuttingDown = true;

    await worker.close();
    await connection.quit();
    await redis.quit();
    await prisma.$disconnect();
}

process.on("SIGINT", () => {
    shutdown().catch(console.error);
});

process.on("SIGTERM", () => {
    shutdown().catch(console.error);
});

