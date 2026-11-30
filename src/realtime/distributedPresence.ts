import { getIO } from "../config/socket";

export async function isUserOnline(
    userId: number
) {
    const sockets = await getIO()
        .in(`user:${userId}`)
        .fetchSockets();

    return sockets.length > 0;
}

export async function getUserConnectionCount(
    userId: number
) {
    const sockets = await getIO()
        .in(`user:${userId}`)
        .fetchSockets();

    return sockets.length;
}