import Redis from "ioredis";
import { env } from "./env";

export const producerConnection = new Redis(
    env.REDIS_URL,
    {
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        connectTimeout: 2000
    }
);

export function createWorkerConnection() {
    return new Redis(env.REDIS_URL, {
        maxRetriesPerRequest: null
    });
}