import { redis } from "../config/redis";

const SCRIPT = `
    local key = KEYS[1]
    local capacity = tonumber(ARGV[1])
    local rate = tonumber(ARGV[2])
    local cost = tonumber(ARGV[3])

    local time = redis.call("TIME")

    local now = tonumber(time[1]) * 1000
        + math.floor(tonumber(time[2]) / 1000)

    local state = redis.call(
        "HMGET", key, "tokens", "lastRefill"
    )

    local tokens = tonumber(state[1]) or capacity
    local last = tonumber(state[2]) or now

    now = math.max(now, last)

    local elapsed = (now - last) / 1000

    tokens = math.min(
        capacity,
        tokens + elapsed * rate
    )

    local allowed = 0
    local retry = 0

    if tokens >= cost then
        tokens = tokens - cost
        allowed = 1
    else
        retry = math.ceil((cost - tokens) / rate)
    end

    redis.call(
        "HSET", key,
        "tokens", tostring(tokens),
        "lastRefill", now
    )

    redis.call(
        "EXPIRE", key,
        math.ceil(capacity / rate) + 1
    )

    return {allowed, math.floor(tokens), retry}
`;

export async function tokenBucket(
    key: string,
    limit: number,
    windowSeconds: number,
    cost = 1
) {
    if (!Number.isFinite(cost) ||
        cost <= 0 || cost > limit) {
        throw new Error("Invalid token cost");
    }

    const rate = limit / windowSeconds;

    const [allowed, remaining, retry] =
        await redis.eval(
            SCRIPT,
            1,
            key,
            limit,
            rate,
            cost
        ) as [number, number, number];

    return {
        allowed: allowed === 1,
        remaining,
        retryAfter: Math.max(1, retry)
    };
}