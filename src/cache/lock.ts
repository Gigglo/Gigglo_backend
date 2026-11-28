import { randomUUID } from "node:crypto";
import { redis } from "../config/redis";

export async function acquireLock(
    key: string,
    ttl = 5000
) {
    const token = randomUUID();

    const result = await redis.set(
        key,
        token,
        "PX",
        ttl,
        "NX"
    );

    return result === "OK" ? token : null;
}

export async function releaseLock(
    key: string,
    token: string
) {
    const script = `
        if redis.call("GET", KEYS[1]) == ARGV[1] then
            return redis.call("DEL", KEYS[1])
        end
        return 0
    `;

    await redis.eval(script, 1, key, token);
}