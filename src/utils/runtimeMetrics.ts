import {
    monitorEventLoopDelay,
    performance
} from "node:perf_hooks";

const histogram = monitorEventLoopDelay({
    resolution: 20
});

histogram.enable();

let previous = performance.eventLoopUtilization();

export function getRuntimeMetrics() {
    const memory = process.memoryUsage();

    const current = performance.eventLoopUtilization();
    const delta = performance.eventLoopUtilization(
        current,
        previous
    );

    previous = current;

    const result = {
        uptime: process.uptime(),

        rssMB: memory.rss / 1024 / 1024,

        heapUsedMB: memory.heapUsed / 1024 / 1024,

        eventLoopP99Ms:
            histogram.percentile(99) / 1e6,

        eventLoopUtilization:
            delta.utilization
    };

    histogram.reset();

    return result;
}