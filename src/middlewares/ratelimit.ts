import { Request, Response, NextFunction } from "express";
import { fixedWindow } from "../ratelimit/fixedWindow";

export function rateLimit(
    namespace: string,
    limit: number,
    windowSeconds: number
) {
    return async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        const identity = req.user
            ? `user:${req.user.id}`
            : `ip:${req.ip}`;

        const key = `gigglo:rl:${namespace}:${identity}`;

        try {
            const result = await fixedWindow(
                key,
                limit,
                windowSeconds
            );

            res.setHeader("X-RateLimit-Limit", limit);

            res.setHeader(
                "X-RateLimit-Remaining",
                result.remaining
            );

            if (!result.allowed) {
                res.setHeader(
                    "Retry-After",
                    result.retryAfter
                );

                return res.status(429).json({
                    success: false,
                    message: "Too many requests"
                });
            }
        } catch {
            console.error("Rate limiter unavailable");

            return res.status(503).json({
                success: false,
                message: "Service temporarily unavailable"
            });
        }

        next();
    };
}