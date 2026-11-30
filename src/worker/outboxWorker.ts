import { prisma } from "../config/database";

import * as OutboxRepository
    from "../repositories/outbox";

import { emailQueue }
    from "../queue/emailqueue";

import { notificationQueue }
    from "../queue/notificationqueue";

import { producerConnection }
    from "../config/queue";

async function publishUserRegistered(
    eventId: string,
    payload: unknown
) {
    const data = payload as {
        userId?: number
    } | null;

    if (
        !data ||
        !Number.isSafeInteger(data.userId) ||
        data.userId! <= 0
    ) {
        throw new Error("Invalid event payload");
    }

    const user = await prisma.user.findUnique({
        where: {
            id: data.userId!
        },
        select: {
            id: true,
            name: true,
            email: true
        }
    });

    if (!user) {
        throw new Error("User no longer exists");
    }

    await emailQueue.add(
        "welcome-email",
        {
            userId: user.id,
            name: user.name,
            email: user.email
        },
        {
            jobId: `email-${eventId}`
        }
    );

    await notificationQueue.add(
        "welcome-notification",
        {
            userId: user.id
        },
        {
            jobId: `notification-${eventId}`
        }
    );
}

async function processBatch() {
    const events =
        await OutboxRepository.findPendingEvents(50);

    for (const event of events) {
        try {
            switch (event.type) {
                case "USER_REGISTERED":
                    await publishUserRegistered(
                        event.id,
                        event.payload
                    );
                    break;

                default:
                    throw new Error("Unknown event type");
            }

            await OutboxRepository.markPublished(
                event.id
            );

            console.log(
                "Event published:", event.id
            );

        } catch (error) {
            await OutboxRepository.markFailed(
                event.id,
                event.attempts
            );

            console.error(
                "Event publication failed:",
                event.id
            );
        }
    }
}

let running = true;

async function startRelay() {
    console.log("Outbox relay started");

    while (running) {
        try {
            await processBatch();
        } catch (error) {
            console.error("Outbox relay error");
        }

        if (running) {
            await new Promise<void>(resolve => {
                setTimeout(resolve, 2000);
            });
        }
    }
}

process.on("SIGINT", () => {
    running = false;
});

process.on("SIGTERM", () => {
    running = false;
});

startRelay()
    .catch(console.error)
    .finally(async () => {
        await emailQueue.close();
        await notificationQueue.close();
        await producerConnection.quit();
        await prisma.$disconnect();
    });