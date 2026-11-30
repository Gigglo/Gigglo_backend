import { Emitter } from "@socket.io/redis-emitter";
import { redis } from "../config/redis";

const emitter = new Emitter(redis, {
    key: "gigglo:socket.io"
});

export function emitDistributedToUser(
    userId: number,
    event: string,
    data: unknown
) {
    emitter
        .to(`user:${userId}`)
        .emit(event, data);
}