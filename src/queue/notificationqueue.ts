import { Queue } from "bullmq";
import { producerConnection } from "../config/queue";

interface NotificationData {
    userId: number;
}

export const notificationQueue =
    new Queue<NotificationData>("notifications", {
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
            }
        }
    });

notificationQueue.on("error", error => {
    console.error("Notification queue error:", error.message);
});

export async function enqueueWelcomeNotification(
    userId: number
) {
    return notificationQueue.add(
        "welcome-notification",
        { userId },
        {
            jobId: `welcome-${userId}`
        }
    );
}