import { Queue } from "bullmq";
import { producerConnection } from "../config/queue";

interface DeadLetterData {
    originalJobId: string;
    originalQueue: string;
    jobName: string;
    userId: number;
    reason: string;
    failedAt: string;
    attemptsMade: number;
}

export const deadLetterQueue =
    new Queue<DeadLetterData>("dead-letters", {
        connection: producerConnection
    });

deadLetterQueue.on("error", error => {
    console.error("DLQ error:", error.message);
});