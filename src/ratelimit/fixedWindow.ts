import { redis } from "../config/redis";

const SCRIPT = `
    local count = redis.call("INCR", KEYS[1])

    if count == 1 then
        redis.call("EXPIRE", KEYS[1], ARGV[1])
    end

    return {count, redis.call("TTL", KEYS[1])}
`;

export async function fixedWindow(
    key: string,
    limit: number,
    windowSeconds: number
) {
    const [count, ttl] = await redis.eval(
        SCRIPT,
        1,
        key,
        windowSeconds
    ) as [number, number];

    return {
        allowed: count <= limit,
        remaining: Math.max(0, limit - count),
        retryAfter: Math.max(1, ttl)
    };
}