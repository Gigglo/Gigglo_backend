import * as NotificationRepository
    from "../repositories/notification";

import { AppError } from "../utils/apperror";
import { emitDistributedToUser } from "../realtime/distributedEmitter";

export async function getNotifications(
    userId: number,
    limit: number,
    cursor?: number
) {
    if (!Number.isInteger(limit) ||
        limit < 1 || limit > 100) {
        throw new AppError("Invalid limit", 400);
    }

    if (cursor !== undefined &&
        (!Number.isInteger(cursor) ||
         cursor <= 0 ||
         cursor > 2147483647)) {
        throw new AppError("Invalid cursor", 400);
    }

    const rows =
        await NotificationRepository.findAll(
            userId, limit, cursor
        );

    const hasNext = rows.length > limit;
    const data = rows.slice(0, limit);

    return {
        data,
        hasNext,
        nextCursor: hasNext
            ? data[data.length - 1].id
            : null
    };
}

export async function syncNotifications(
    userId: number,
    afterId: number,
    limit: number
) {
    if (!Number.isInteger(afterId) ||
        afterId < 0 ||
        afterId > 2147483647) {
        throw new AppError("Invalid sync cursor", 400);
    }

    if (!Number.isInteger(limit) ||
        limit < 1 || limit > 100) {
        throw new AppError("Invalid limit", 400);
    }

    const rows =
        await NotificationRepository.findAfter(
            userId, afterId, limit
        );

    const hasMore = rows.length > limit;
    const data = rows.slice(0, limit);

    return {
        data,
        hasMore,
        nextCursor: data.length
            ? data[data.length - 1].id
            : afterId
    };
}

export async function getUnreadCount(userId: number) {
    const unreadCount = await NotificationRepository.countUnread(userId);
    return { unreadCount };
}

export async function markNotificationRead(id: number, userId: number) {
    if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
        throw new AppError("Invalid notification ID", 400);
    }

    const result = await NotificationRepository.markRead(id, userId);
    if (result.count === 1) {
        emitDistributedToUser(userId, "notification:read", { id });
    }
    return { updated: result.count === 1 };
}

export async function markAllNotificationsRead(userId: number) {
    const result = await NotificationRepository.markAllRead(userId);
    if (result.count > 0) {
        emitDistributedToUser(userId, "notification:read-all", {
            updatedCount: result.count
        });
    }
    return { updatedCount: result.count };
}

