import { getIO } from "../config/socket";

export function emitToUser(
    userId: number,
    event: string,
    data: unknown
) {
    getIO()
        .to(`user:${userId}`)
        .emit(event, data);
}