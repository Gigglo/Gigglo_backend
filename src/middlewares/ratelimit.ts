import { Request, Response, NextFunction } from "express";
import { fixedWindow } from "../ratelimit/fixedWindow";
import { slidingWindow } from "../ratelimit/slidingWindow";
import { tokenBucket } from "../ratelimit/tokenbucket";


const strategies = {
    fixed: fixedWindow,
    sliding: slidingWindow,
    token: tokenBucket
};

type Strategy = keyof typeof strategies;

export function rateLimit(
    namespace: string,
    limit: number,
    windowSeconds: number,
    strategy: Strategy = "fixed"
) {
    if (
    !Number.isSafeInteger(limit) || limit < 1 ||
    !Number.isSafeInteger(windowSeconds) ||
    windowSeconds < 1
    ) {
        throw new Error("Invalid rate limit configuration");
    }

    return async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        const identity = req.user
            ? `user:${req.user.id}`
            : `ip:${req.ip}`;

        const key = `gigglo:rl:${strategy}:${namespace}:${identity}`;

        try {
            const result = await strategies[strategy](
                key, limit, windowSeconds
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