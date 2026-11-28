import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/JWTutil";
import { AppError } from "../utils/apperror";

export function authenticate(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return next(new AppError("Access token required", 401));
    }

    const token = header.slice(7);

    try {
        const decoded = verifyAccessToken(token);

        if (typeof decoded === "string" || !decoded.sub) {
            throw new Error("Invalid payload");
        }

        const userId = Number(decoded.sub);

        if (!Number.isSafeInteger(userId) || userId <= 0) {
            throw new Error("Invalid user ID");
        }

        req.user = { id: userId };

    } catch {
        return next(new AppError("Invalid or expired token", 401));
    }

    next();
}