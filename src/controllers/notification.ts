import type { Request, Response } from "express";

import * as NotificationService
    from "../service/notification";

import { AppError } from "../utils/apperror";

export async function getNotifications(
    req: Request,
    res: Response
) {
    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const { limit, cursor } = req.query;

    for (const value of [limit, cursor]) {
        if (value !== undefined &&
            (typeof value !== "string" ||
             !/^\d+$/.test(value))) {
            throw new AppError("Invalid query", 400);
        }
    }

    const result =
        await NotificationService.getNotifications(
            req.user.id,
            Number(limit ?? 20),
            cursor === undefined
                ? undefined
                : Number(cursor)
        );

    return res.status(200).json({
        success: true,
        ...result
    });
}

export async function syncNotifications(
    req: Request,
    res: Response
) {
    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const { afterId, limit } = req.query;

    for (const value of [afterId, limit]) {
        if (value !== undefined &&
            (typeof value !== "string" ||
             !/^\d+$/.test(value))) {
            throw new AppError("Invalid query", 400);
        }
    }

    const result =
        await NotificationService.syncNotifications(
            req.user.id,
            Number(afterId ?? 0),
            Number(limit ?? 20)
        );

    return res.status(200).json({
        success: true,
        ...result
    });
}

export async function getUnreadCount(
    req: Request,
    res: Response
) {
    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const result =
        await NotificationService.getUnreadCount(req.user.id);

    return res.status(200).json({
        success: true,
        ...result
    });
}

export async function markAllNotificationsRead(
    req: Request,
    res: Response
) {
    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const result =
        await NotificationService.markAllNotificationsRead(req.user.id);

    return res.status(200).json({
        success: true,
        ...result
    });
}

export async function markNotificationRead(
    req: Request,
    res: Response
) {
    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const id = Number(req.params.id);

    const result =
        await NotificationService.markNotificationRead(id, req.user.id);

    return res.status(200).json({
        success: true,
        ...result
    });
}