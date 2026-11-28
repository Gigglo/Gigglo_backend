import { redis } from "../config/redis";

export async function getCache<T>(
    key: string
): Promise<T | null> {
    try {
        const value = await redis.get(key);

        return value === null
            ? null
            : JSON.parse(value) as T;
    } catch (error) {
        console.warn("Cache read failed");
        return null;
    }
}

/** Adds random +/- jitter to a cache TTL (in seconds) to prevent synchronized expirations. */
export function withJitter(ttl: number, jitterRatio = 0.2): number {
    if (ttl <= 1 || jitterRatio <= 0) return Math.max(1, Math.round(ttl));
    const offset = (Math.random() * 2 - 1) * ttl * jitterRatio;
    return Math.max(1, Math.round(ttl + offset));
}

export async function setCache<T>(
    key: string,
    value: T,
    ttl: number,
    jitterRatio = 0.2
): Promise<void> {
    const effectiveTtl = withJitter(ttl, jitterRatio);
    try {
        await redis.set(
            key,
            JSON.stringify(value),
            "EX",
            effectiveTtl
        );
    } catch (error) {
        console.warn("Cache write failed");
    }
}

export async function deleteCache(
    key: string
): Promise<void   > {
    try {
        await redis.del(key)
    } catch (error) {
        console.warn("delete failed")       
    }
}
