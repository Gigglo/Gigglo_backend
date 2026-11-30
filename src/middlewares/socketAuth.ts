import type { Socket } from "socket.io";
import { verifyAccessToken } from "../utils/JWTutil";

export function socketAuth(
    socket: Socket,
    next: (error?: Error) => void
) {
    try {
        const token = socket.handshake.auth.token;

        if (typeof token !== "string") {
            return next(new Error("Unauthorized"));
        }

        const decoded = verifyAccessToken(token);

        if (typeof decoded === "string") {
            return next(new Error("Unauthorized"));
        }

        const userId = Number(decoded.sub);

        if (
            !Number.isSafeInteger(userId) ||
            userId <= 0 ||
            typeof decoded.exp !== "number"
        ) {
            return next(new Error("Unauthorized"));
        }

        socket.data.userId = userId;
        socket.data.expiresAt = decoded.exp * 1000;

        next();

    } catch {
        next(new Error("Unauthorized"));
    }
}