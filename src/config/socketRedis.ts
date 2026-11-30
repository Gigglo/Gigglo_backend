import Redis from "ioredis";
import { env } from "./env";

export const socketPub = new Redis(
    env.REDIS_URL,
    {
        lazyConnect: true,
        maxRetriesPerRequest: 1
    }
);

export const socketSub = socketPub.duplicate();

socketPub.on("error", error => {
    console.error("Socket publisher:", error.message);
});

socketSub.on("error", error => {
    console.error("Socket subscriber:", error.message);
});

export async function connectSocketRedis() {
    await Promise.all([
        socketPub.connect(),
        socketSub.connect()
    ]);
}