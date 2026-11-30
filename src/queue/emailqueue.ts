import { Queue } from "bullmq";
import { producerConnection } from "../config/queue";

export interface WelcomeEmailData {
    userId: number;
    email: string;
    name: string;
}

export const emailQueue = new Queue<WelcomeEmailData>(
    "emails",
    {
        connection: producerConnection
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