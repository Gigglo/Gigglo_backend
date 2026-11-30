import { Worker, UnrecoverableError } from "bullmq";

import { createWorkerConnection }
    from "../config/queue";

import { prisma } from "../config/database";

const connection = createWorkerConnection();

const worker = new Worker(
    "maintenance",

    async job => {
        if (job.name === "cleanup-expired-sessions") {

            const result =
                await prisma.session.deleteMany({
                    where: {
                        expiresAt: {
                            lte: new Date()
                        }
                    }
                });

            console.log(
                "Expired sessions removed:",
                result.count
            );

            return result;
        }

        throw new UnrecoverableError("Unknown job");
    },

    {
        connection,
        concurrency: 1
    }
);

worker.on("error", error => {
    console.error("Maintenance worker error:", error.message);
});