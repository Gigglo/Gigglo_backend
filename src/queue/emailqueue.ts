import { Queue } from "bullmq";
import { producerConnection } from "../config/queue";
//import { deadLetterQueue } from "../queue/deadletter";


export interface WelcomeEmailData {
    userId: number;
    email: string;
    name: string;
}

export const emailQueue = new Queue<WelcomeEmailData>(
    "emails",
    {
        connection: producerConnection,

        defaultJobOptions: {
            attempts: 5,

            backoff: {
                type: "exponential",
                delay: 2000,
                jitter: 0.5
            },

            removeOnComplete: {
                age: 86400,
                count: 1000
            },

            removeOnFail: {
                age: 604800,
                count: 5000
            }
        }
    }
);
emailQueue.on("error", error => {
    console.error("Email queue error:", error.message);
});

export async function enqueueWelcomeEmail(
    data: WelcomeEmailData
) {
    return emailQueue.add("welcome-email", data);
}