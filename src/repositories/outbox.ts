import { prisma } from "../config/database";

export async function findPendingEvents(
    limit = 50
) {
    return prisma.outboxEvent.findMany({
        where: {
            publishedAt: null,
            nextRetryAt: {
                lte: new Date()
            }
        },
        orderBy: [
            { createdAt: "asc" },
            { id: "asc" }
        ],
        take: limit
    });
}

export async function markPublished(id: string) {
    return prisma.outboxEvent.updateMany({
        where: {
            id,
            publishedAt: null
        },
        data: {
            publishedAt: new Date(),
            lastError: null
        }
    });
}

export async function markFailed(
    id: string,
    attempts: number
) {
    const delay = Math.min(
        1000 * 2 ** Math.min(attempts, 16),
        60000
    );

    return prisma.outboxEvent.updateMany({
        where: {
            id,
            publishedAt: null
        },
        data: {
            attempts: {
                increment: 1
            },
            lastError: "Event publication failed",
            nextRetryAt: new Date(
                Date.now() + delay
            )
        }
    });
}