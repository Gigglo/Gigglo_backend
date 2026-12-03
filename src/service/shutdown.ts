import type { Server } from "node:http";

import { prisma } from "../config/database";
import { redis } from "../config/redis";
import {
    socketPub,
    socketSub
} from "../config/socketRedis";

import { getIO } from "../config/socket";
import { beginShutdown } from "../config/lifecycle";

export function registerShutdown(server: Server) {
    let stopping = false;

    async function shutdown(signal: string) {
        if (stopping) return;

        stopping = true;
        beginShutdown();

        console.log(`Received ${signal}`);

        const deadline = setTimeout(() => {
            console.error("Shutdown deadline exceeded");
            process.exit(1);
        }, 25000);

        try {
            await new Promise<void>((resolve) => {
                getIO().close(() => resolve());
            });

            if (server.listening) {
                await new Promise<void>((resolve, reject) => {
                    server.close(error => {
                        if (error) reject(error);
                        else resolve();
                    });
                });
            }

            const results = await Promise.allSettled([
                prisma.$disconnect(),
                redis.quit(),
                socketPub.quit(),
                socketSub.quit()
            ]);

            const failed = results.some(
                result => result.status === "rejected"
            );

            clearTimeout(deadline);

            console.log("Shutdown completed");

            process.exit(failed ? 1 : 0);
        } catch (error) {
            clearTimeout(deadline);
            console.error("Shutdown failed", error);
            process.exit(1);
        }
    }

    process.on("SIGTERM", () => {
        void shutdown("SIGTERM");
    });

    process.on("SIGINT", () => {
        void shutdown("SIGINT");
    });
}