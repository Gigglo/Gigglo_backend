const onlineUsers =
    new Map<number, Set<string>>();

export function addConnection(
    userId: number,
    socketId: string
) {
    let sockets = onlineUsers.get(userId);

    if (!sockets) {
        sockets = new Set<string>();
        onlineUsers.set(userId, sockets);
    }

    const wasOffline = sockets.size === 0;

    sockets.add(socketId);

    return wasOffline;
}

export function removeConnection(
    userId: number,
    socketId: string
) {
    const sockets = onlineUsers.get(userId);

    if (!sockets) return false;

    const removed = sockets.delete(socketId);

    if (!removed) return false;

    if (sockets.size === 0) {
        onlineUsers.delete(userId);
        return true;
    }

    return false;
}

export function isOnline(userId: number) {
    return onlineUsers.has(userId);
}

export function getOnlineCount() {
    return onlineUsers.size;
}

export function getConnectionCount(userId: number) {
    return onlineUsers.get(userId)?.size ?? 0;
}