import { Worker,UnrecoverableError } from "bullmq";
import { createWorkerConnection, producerConnection } from "../config/queue";
import type { WelcomeEmailData } from "../queue/emailqueue";
import { deadLetterQueue } from "../queue/deadletter"


const connection = createWorkerConnection();

const worker = new Worker<WelcomeEmailData>(
    "emails",
    async job => {
        if (job.name !== "welcome-email") {
            throw new UnrecoverableError("Unknown email job");
        }

        if (
            typeof job.data.email !== "string" ||
            !job.data.email.includes("@") ||
            !Number.isInteger(job.data.userId)
        ) {
            throw new UnrecoverableError(
                "Invalid email payload"
            );
        }

        console.log("Processing job:", job.id);

        try {
            await new Promise<void>(resolve => {
                setTimeout(resolve, 2000);
            });
        } catch (err) {
            // Transient errors (e.g. SMTP/network timeout) are thrown as regular Error so BullMQ retries
            throw new Error(
                err instanceof Error ? err.message : "Temporary failure"
            );
        }

        console.log(
            "Simulated welcome email sent to:",
            job.data.userId
        );

        return { sent: true };
    },
    {
        connection,
        concurrency: 1
    }
);

worker.on("completed", job => {
    console.log("Job completed:", job.id);
});

worker.on("failed", async (job, error) => {
    if (!job) return;

    console.error("Job failed:", job.id);

    try {
        const state = await job.getState();

        if (state !== "failed") return;

        await deadLetterQueue.add(
            "failed-email",
            {
                originalJobId: String(job.id),
                originalQueue: "emails",
                jobName: job.name,
                userId: job.data.userId,
                reason: error.message,
                failedAt: new Date().toISOString(),
                attemptsMade: job.attemptsMade
            },
            {
                jobId: `emails-${job.id}`
            }
        );

        console.log("Job recorded in DLQ");
    } catch (error) {
        console.error("DLQ publishing failed", error);
    }
});


worker.on("error", error => {
    console.error("Worker error:", error.message);
});

console.log("Email worker started");

let shuttingDown = false;

async function shutdown() {
    if (shuttingDown) return;

    shuttingDown = true;

    console.log("Shutting down worker...");

    await worker.close();
    await deadLetterQueue.close();
    await connection.quit();
    await producerConnection.quit();

    console.log("Worker stopped");
}

process.on("SIGINT", () => {
    shutdown().catch(console.error);
});

process.on("SIGTERM", () => {
    shutdown().catch(console.error);
});