import "dotenv/config";

const port = Number(process.env.PORT ?? 3000);
const jwtSecret = process.env.JWT_ACCESS_SECRET;

if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error("Invalid PORT configuration");
}

if (!jwtSecret || jwtSecret.length < 64) {
    throw new Error("Invalid JWT_ACCESS_SECRET");
}


export const env = {
    PORT: port,
    NODE_ENV: process.env.NODE_ENV ?? "development",
    JWT_ACCESS_SECRET: jwtSecret,
    REDIS_URL: process.env.REDIS_URL ?? "redis://127.0.0.1:6379",
};