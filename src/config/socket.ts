import { Server } from "socket.io";
import type { Server as HttpServer } from "node:http";
import { createAdapter }
    from "@socket.io/redis-adapter";

import {
    socketPub,
    socketSub,
    connectSocketRedis
} from "./socketRedis";

import { socketAuth }
    from "../middlewares/socketAuth";

import { tokenBucket }
    from "../ratelimit/tokenbucket";

import {
    addConnection,
    removeConnection,
    getOnlineCount
} from "../realtime/presence";

let io: Server | undefined;

export async function initializeSocket(server: HttpServer) {
    io = new Server(server, {
        transports: ["websocket"],

        cors: {
            origin: "http://localhost:5173"
        },

        maxHttpBufferSize: 64 * 1024
    });

    try {
        await connectSocketRedis();
        io.adapter(createAdapter(socketPub, socketSub, {
            key: "gigglo:socket.io"
        }));
        console.log("Socket Redis adapter connected");
    } catch (error) {
        console.warn("Socket Redis adapter unavailable, using default adapter:", error);
    }

    io.use(socketAuth);

    io.use(async (socket, next) => {
        try {
            const key = `gigglo:rl:ws:connect:user:${socket.data.userId}`;
            const result = await tokenBucket(key, 10, 60);

            if (!result.allowed) {
                return next(new Error("Too many connections"));
            }

            next();
        } catch {
            next(new Error("Rate limiter unavailable"));
        }
    });

    io.on("connection", socket => {
        const userId = socket.data.userId;

        socket.use(async ([event], next) => {
            try {
                const key = `gigglo:rl:ws:event:user:${userId}`;
                const result = await tokenBucket(key, 30, 60);

                if (!result.allowed) {
                    socket.emit("rate_limited", {
                        event,
                        retryAfter: result.retryAfter
                    });
                    return next(new Error("Too many requests"));
                }

                next();
            } catch {
                next(new Error("Rate limiter unavailable"));
            }
        });

        const remainingTime =
            socket.data.expiresAt - Date.now();

        if (remainingTime <= 0) {
            socket.disconnect(true);
            return;
        }

        socket.join(`user:${userId}`);

        const becameOnline = addConnection(
            userId,
            socket.id
        );

        if (becameOnline) {
            console.log(`User ${userId} is online`);
        }

        const expiryTimer = setTimeout(() => {
            socket.emit("auth:expired");
            socket.disconnect(true);
        }, remainingTime);

        socket.on("disconnect", () => {
            clearTimeout(expiryTimer);

            const becameOffline = removeConnection(
                userId,
                socket.id
            );

            if (becameOffline) {
                console.log(`User ${userId} is offline`);
            }

            console.log(
                "Online users:",
                getOnlineCount()
            );
        });

        socket.emit("welcome", {
            userId,
            message: "Authenticated successfully"
        });
    });

    return io;
}

export function getIO() {
    if (!io) {
        throw new Error("Socket.IO not initialized");
    }

    return io;
}