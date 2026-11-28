import { randomUUID } from "node:crypto";
import { redis } from "../config/redis";

const KEY = "gigglo:jobs:generation";

export async function getGeneration() {
    try {
        let generation = await redis.get(KEY);

        if (generation === null) {
            await redis.set(
                KEY,
                randomUUID(),
                "NX"
            );

            generation = await redis.get(KEY);
        }

        return generation;
    } catch {
        return null;
    }
}

export async function invalidateListings() {
    try {
        await redis.set(KEY, randomUUID());
    } catch {
        console.warn("Listing invalidation failed");
    }
}