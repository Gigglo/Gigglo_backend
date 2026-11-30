import assert from "node:assert/strict";
import { io } from "socket.io-client";
import { prisma } from "../config/database";
import { redis } from "../config/redis";
import { producerConnection } from "../config/queue";
import { emailQueue } from "../queue/emailqueue";
import { notificationQueue } from "../queue/notificationqueue";
import { maintenanceQueue } from "../queue/maintaince";
import { emitDistributedToUser } from "../realtime/distributedEmitter";

const BASE_URL = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000";

async function request(
    path: string,
    options: RequestInit = {}
): Promise<{ status: number; headers: Headers; body: any }> {
    const res = await fetch(`${BASE_URL}${path}`, options);
    const text = await res.text();
    let body: any = null;
    try {
        body = text ? JSON.parse(text) : null;
    } catch {
        body = text;
    }
    return { status: res.status, headers: res.headers, body };
}

async function main() {
    console.log(`Running full system check against ${BASE_URL}...`);

    // 1. PostgreSQL, Redis & BullMQ queues
    await prisma.$queryRaw`SELECT 1`;
    console.log("[PASS] PostgreSQL connected");

    const pong = await redis.ping();
    assert.equal(pong, "PONG");
    console.log("[PASS] Redis PING -> PONG");

    await Promise.all([
        emailQueue.waitUntilReady(),
        notificationQueue.waitUntilReady(),
        maintenanceQueue.waitUntilReady()
    ]);
    console.log("[PASS] BullMQ queues ready (emails, notifications, maintenance)");

    // 2. Health endpoint
    const health = await request("/health");
    assert.equal(health.status, 200);
    assert.equal(health.body?.success, true);
    console.log("[PASS] GET /health -> 200");

    // 3. Auth protection & login
    const unauth = await request("/api/auth/me");
    assert.equal(unauth.status, 401);
    console.log("[PASS] GET /api/auth/me (no token) -> 401");

    const login = await request("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            email: "alice@example.com",
            password: "password123"
        })
    });
    assert.equal(login.status, 200);
    const accessToken: string =
        login.body?.data?.accessToken ?? login.body?.data?.token;
    assert.ok(accessToken, "Expected accessToken from login");
    console.log("[PASS] POST /api/auth/login -> 200");

    const authHeaders = {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
    };

    const me = await request("/api/auth/me", { headers: authHeaders });
    assert.equal(me.status, 200);
    assert.equal(me.body?.data?.email, "alice@example.com");
    assert.ok(me.headers.get("x-ratelimit-limit"), "Expected rate limit header on /me");
    console.log("[PASS] GET /api/auth/me (sliding rate limit) -> 200");

    // 4. Jobs CRUD, pagination, cursor cache, claim, and cleanup
    const created = await request("/api/jobs", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ title: "__check_all_job__", budget: 750 })
    });
    assert.equal(created.status, 201);
    const jobId: number = created.body?.data?.id;
    assert.ok(Number.isInteger(jobId), "Expected created job id");
    console.log(`[PASS] POST /api/jobs -> 201 (id: ${jobId})`);

    try {
        const list = await request("/api/jobs?page=1&limit=2", { headers: authHeaders });
        assert.equal(list.status, 200);
        assert.ok(list.headers.get("x-ratelimit-limit"), "Expected rate limit header on /jobs");
        console.log("[PASS] GET /api/jobs (offset + fixed rate limit) -> 200");

        const cursor1 = await request("/api/jobs/cursor?limit=2", { headers: authHeaders });
        assert.equal(cursor1.status, 200);
        assert.ok(Array.isArray(cursor1.body?.data));
        const cursor2 = await request("/api/jobs/cursor?limit=2", { headers: authHeaders });
        assert.equal(cursor2.status, 200);
        console.log("[PASS] GET /api/jobs/cursor (miss + hit) -> 200");

        const byId = await request(`/api/jobs/${jobId}`, { headers: authHeaders });
        assert.equal(byId.status, 200);
        console.log(`[PASS] GET /api/jobs/${jobId} -> 200`);

        const updated = await request(`/api/jobs/${jobId}`, {
            method: "PATCH",
            headers: authHeaders,
            body: JSON.stringify({ budget: 900 })
        });
        assert.equal(updated.status, 200);
        assert.equal(updated.body?.data?.budget, 900);
        console.log(`[PASS] PATCH /api/jobs/${jobId} -> 200`);

        const claimed = await request(`/api/jobs/${jobId}/claim`, {
            method: "PATCH",
            headers: authHeaders
        });
        assert.equal(claimed.status, 200);
        console.log(`[PASS] PATCH /api/jobs/${jobId}/claim -> 200`);
    } finally {
        const deleted = await request(`/api/jobs/${jobId}`, {
            method: "DELETE",
            headers: authHeaders
        });
        assert.equal(deleted.status, 200);
        console.log(`[PASS] DELETE /api/jobs/${jobId} -> 200 (cleaned up)`);
    }

    // 5. Socket.IO auth rejection
    await new Promise<void>((resolve, reject) => {
        const badSocket = io(BASE_URL, {
            auth: { token: "invalid-token" },
            reconnection: false,
            timeout: 3000
        });
        badSocket.on("connect", () => {
            badSocket.disconnect();
            reject(new Error("Expected invalid token socket to be rejected"));
        });
        badSocket.on("connect_error", err => {
            assert.equal(err.message, "Unauthorized");
            badSocket.disconnect();
            resolve();
        });
    });
    console.log("[PASS] Socket.IO rejected invalid token");

    // 6. Socket.IO auth + welcome + distributed Redis emitter
    await new Promise<void>((resolve, reject) => {
        const socket = io(BASE_URL, {
            auth: { token: accessToken },
            reconnection: false,
            timeout: 5000
        });

        const timer = setTimeout(() => {
            socket.disconnect();
            reject(new Error("Timed out waiting for Socket.IO distributed event"));
        }, 5000);

        socket.on("connect_error", err => {
            clearTimeout(timer);
            socket.disconnect();
            reject(err);
        });

        socket.on("welcome", payload => {
            assert.equal(payload?.userId, 1);
            // Wait briefly for room join + Redis adapter subscription, then emit via Redis Emitter
            setTimeout(() => {
                emitDistributedToUser(1, "notification:new", { check: true });
            }, 200);
        });

        socket.on("notification:new", payload => {
            assert.equal(payload?.check, true);
            clearTimeout(timer);
            socket.disconnect();
            resolve();
        });
    });
    console.log("[PASS] Socket.IO connected, authenticated, and received distributed Redis event");

    console.log("\nALL SYSTEM CHECKS PASSED!");
}

main()
    .catch(err => {
        console.error("\n[FAIL]", err);
        process.exitCode = 1;
    })
    .finally(async () => {
        await Promise.allSettled([
            emailQueue.close(),
            notificationQueue.close(),
            maintenanceQueue.close(),
            redis.quit(),
            prisma.$disconnect()
        ]);
        producerConnection.disconnect();
    });
