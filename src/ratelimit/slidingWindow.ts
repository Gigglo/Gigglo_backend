import { redis } from "../config/redis";
import { randomUUID } from "node:crypto";

const SCRIPT = `
    local key = KEYS[1]
    local limit = tonumber(ARGV[1])
    local window = tonumber(ARGV[2])
    local member = ARGV[3]

    local time = redis.call("TIME")
    local now = tonumber(time[1]) * 1000
        + math.floor(tonumber(time[2]) / 1000)

    redis.call(
        "ZREMRANGEBYSCORE",
        key, "-inf", now - window
    )

    local count = redis.call("ZCARD", key)

    if count >= limit then
        local oldest = redis.call(
            "ZRANGE", key, 0, 0, "WITHSCORES"
        )

        local retry = tonumber(oldest[2])
            + window - now

        return {0, 0, retry}
    end

    redis.call("ZADD", key, now, member)
    redis.call("PEXPIRE", key, window)

    return {1, limit - count - 1, 0}
`;

export async function slidingWindow(
    key: string,
    limit: number,
    windowSeconds: number
) {
    const [allowed, remaining, retry] =
        await redis.eval(
            SCRIPT,
            1,
            key,
            limit,
            windowSeconds * 1000,
            randomUUID()
        ) as [number, number, number];

    return {
        allowed: allowed === 1,
        remaining,
        retryAfter: Math.max(
            1, Math.ceil(retry / 1000)
        )
    };
}