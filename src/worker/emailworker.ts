import { Worker } from "bullmq";
import { createWorkerConnection } from "../config/queue";
import type { WelcomeEmailData } from "../queue/emailqueue";

const connection = createWorkerConnection();

const worker = new Worker<WelcomeEmailData>(
    "emails",
    async job => {
        if (job.name !== "welcome-email") {
            throw new Error("Unknown email job");
        }

        console.log("Processing job:", job.id);

        await new Promise<void>(resolve => {
            setTimeout(resolve, 2000);
        });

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

worker.on("failed", (job, error) => {
    console.error("Job failed:", job?.id, error.message);
});

worker.on("error", error => {
    console.error("Worker error:", error.message);
});

console.log("Email worker started");