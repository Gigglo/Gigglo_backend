import { prisma } from "../config/database";

export async function createWelcomeNotification(
    userId: number
) {
    const jobKey = `welcome-notification:${userId}`;

    return prisma.$transaction(async tx => {
        const result =
            await tx.processedJob.createMany({
                data: [{ jobKey }],
                skipDuplicates: true
            });

        if (result.count === 0) {
            return {
                duplicate: true as const,
                notification: null
            };
        }

        const notification =
            await tx.notification.create({
                data: {
                    userId,
                    title: "Welcome to Gigglo!",
                    message: "Your account is ready."
                }
            });

        return {
            duplicate: false as const,
            notification
        };
    });
}

export async function findAll(
    userId: number,
    limit: number,
    cursor?: number
) {
    return prisma.notification.findMany({
        where: {
            userId,
            id: cursor === undefined
                ? undefined
                : { lt: cursor }
        },
        orderBy: { id: "desc" },
        take: limit + 1
    });
}

export async function findAfter(
    userId: number,
    afterId: number,
    limit: number
) {
    return prisma.notification.findMany({
        where: {
            userId,
            id: { gt: afterId }
        },
        orderBy: { id: "asc" },
        take: limit + 1
    });
}

export async function countUnread(userId: number) {
    return prisma.notification.count({
        where: {
            userId,
            isRead: false
        }
    });
}

export async function markRead(
    id: number,
    userId: number
) {
    return prisma.notification.updateMany({
        where: {
            id,
            userId,
            isRead: false
        },
        data: {
            isRead: true,
            readAt: new Date()
        }
    });
}

export async function markAllRead(userId: number) {
    return prisma.notification.updateMany({
        where: {
            userId,
            isRead: false
        },
        data: {
            isRead: true,
            readAt: new Date()
        }
    });
}