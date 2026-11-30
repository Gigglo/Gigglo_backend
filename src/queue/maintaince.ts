import { Queue } from "bullmq";
import { producerConnection } from "../config/queue";

export const maintenanceQueue = new Queue(
    "maintenance",
    {
        connection: producerConnection,

        defaultJobOptions: {
            attempts: 3,

            backoff: {
                type: "exponential",
                delay: 2000
            },

            removeOnComplete: 100,
            removeOnFail: 500
        }
    }
);

maintenanceQueue.on("error", error => {
    console.error("Maintenance queue error");
});