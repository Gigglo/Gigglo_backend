import { Router } from "express";
import { prisma } from "../config/database";
import { redis } from "../config/redis";
import { withTimeout } from "../utils/timeout";
import { isShuttingDown } from "../config/lifecycle";
import { getRuntimeMetrics } from "../utils/runtimeMetrics";

const router = Router();

router.get("/live", (_req, res) => {
    res.status(200).json({
        status: "alive"
    });
});

router.get("/metrics", (_req, res) => {
    res.status(200).json(getRuntimeMetrics());
});

router.get("/ready", async (_req, res) => {
    if (isShuttingDown()) {
        return res.status(503).json({
            status: "not_ready"
        });
    }

    const results = await Promise.allSettled([
        withTimeout(
            prisma.$queryRaw`SELECT 1`,
            1500
        ),
        withTimeout(redis.ping(), 1500)
    ]);

    const ready = results.every(
        result => result.status === "fulfilled"
    );

    res.status(ready ? 200 : 503).json({
        status: ready ? "ready" : "not_ready"
    });
});

export default router;