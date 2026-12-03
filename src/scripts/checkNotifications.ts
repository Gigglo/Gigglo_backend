import assert from "node:assert/strict";
import { io } from "socket.io-client";
import { prisma } from "../config/database";

const BASE_URL = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000";

async function login(email: string, password: string): Promise<string> {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    });
    assert.equal(res.status, 200, `Expected login 200 for ${email}`);
    const body = (await res.json()) as any;
    const token = body?.data?.accessToken ?? body?.data?.token;
    assert.ok(token, `Missing access token for ${email}`);
    return token;
}

async function main() {
    console.log(`Running notification checks against ${BASE_URL}...`);

    // 1. Authentication required
    const unauth = await fetch(`${BASE_URL}/api/notifications`);
    assert.equal(unauth.status, 401);
    console.log("[PASS] Unauthenticated /api/notifications -> 401");

    const aliceToken = await login("alice@example.com", "password123");
    const bobToken = await login("bob@example.com", "password123");

    const n1 = await prisma.notification.create({
        data: { userId: 1, title: "__test_n1__", message: "First test notification" }
    });
    const n2 = await prisma.notification.create({
        data: { userId: 1, title: "__test_n2__", message: "Second test notification" }
    });

    const socket = io(BASE_URL, {
        auth: { token: aliceToken },
        reconnection: false,
        timeout: 5000
    });

    try {
        const readEvents: Array<{ type: string; payload: any }> = [];

        await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(
                () => reject(new Error("Socket connection timed out")),
                5000
            );
            socket.on("welcome", () => {
                clearTimeout(timer);
                setTimeout(resolve, 150);
            });
            socket.on("connect_error", err => {
                clearTimeout(timer);
                reject(err);
            });
        });

        socket.on("notification:read", payload => {
            readEvents.push({ type: "notification:read", payload });
        });
        socket.on("notification:read-all", payload => {
            readEvents.push({ type: "notification:read-all", payload });
        });

        // 2. Paginated list
        const listRes = await fetch(`${BASE_URL}/api/notifications?limit=1`, {
            headers: { Authorization: `Bearer ${aliceToken}` }
        });
        assert.equal(listRes.status, 200);
        const listBody = (await listRes.json()) as any;
        assert.equal(listBody.data.length, 1);
        assert.equal(listBody.hasNext, true);
        console.log("[PASS] Paginated GET /api/notifications -> 200");

        // 3. Ownership check (Bob cannot mark Alice's notification read)
        const bobReadRes = await fetch(`${BASE_URL}/api/notifications/${n1.id}/read`, {
            method: "PATCH",
            headers: { Authorization: `Bearer ${bobToken}` }
        });
        assert.equal(bobReadRes.status, 200);
        const bobRead = (await bobReadRes.json()) as any;
        assert.equal(bobRead.updated, false);
        console.log("[PASS] Ownership enforced (Bob cannot mark Alice's notification read)");

        // 4. Mark single read + idempotency
        const read1 = (await (
            await fetch(`${BASE_URL}/api/notifications/${n1.id}/read`, {
                method: "PATCH",
                headers: { Authorization: `Bearer ${aliceToken}` }
            })
        ).json()) as any;
        assert.equal(read1.updated, true);

        const read2 = (await (
            await fetch(`${BASE_URL}/api/notifications/${n1.id}/read`, {
                method: "PATCH",
                headers: { Authorization: `Bearer ${aliceToken}` }
            })
        ).json()) as any;
        assert.equal(read2.updated, false);
        console.log("[PASS] Mark read + idempotency");

        // 5. Offline notification recovery (/sync)
        const sync = (await (
            await fetch(
                `${BASE_URL}/api/notifications/sync?afterId=${n1.id - 1}&limit=10`,
                { headers: { Authorization: `Bearer ${aliceToken}` } }
            )
        ).json()) as any;
        assert.ok(sync.data.some((item: any) => item.id === n2.id));
        console.log(`[PASS] Offline sync recovered ${sync.data.length} notifications`);

        // 6. Client-side deduplication by notification id
        const store = new Map<number, any>();
        for (const item of [n2, ...sync.data]) {
            store.set(item.id, item);
        }
        assert.equal(store.size, sync.data.length);
        console.log(`[PASS] Client-side deduplication (${store.size} unique items)`);

        // 7. Mark all read + unread count
        const readAll = (await (
            await fetch(`${BASE_URL}/api/notifications/read-all`, {
                method: "PATCH",
                headers: { Authorization: `Bearer ${aliceToken}` }
            })
        ).json()) as any;
        assert.ok(readAll.updatedCount >= 1);

        const unread = (await (
            await fetch(`${BASE_URL}/api/notifications/unread-count`, {
                headers: { Authorization: `Bearer ${aliceToken}` }
            })
        ).json()) as any;
        assert.equal(unread.unreadCount, 0);
        console.log("[PASS] Mark all read + unread count = 0");

        // 8. Cross-device Socket.IO read-state updates
        await new Promise(resolve => setTimeout(resolve, 200));
        assert.ok(
            readEvents.some(e => e.type === "notification:read" && e.payload?.id === n1.id),
            "Expected notification:read event"
        );
        assert.ok(
            readEvents.some(e => e.type === "notification:read-all"),
            "Expected notification:read-all event"
        );
        console.log(`[PASS] Cross-device read-state events received (${readEvents.length})`);

        console.log("\nALL NOTIFICATION CHECKS PASSED!");
    } finally {
        socket.disconnect();
        await prisma.notification.deleteMany({
            where: { id: { in: [n1.id, n2.id] } }
        });
        await prisma.$disconnect();
    }
}

main().catch(err => {
    console.error("\n[FAIL]", err);
    process.exitCode = 1;
});
