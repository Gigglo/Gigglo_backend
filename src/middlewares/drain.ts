import type {
    Request,
    Response,
    NextFunction
} from "express";

import {
    isShuttingDown
} from "../config/lifecycle";

let activeRequests = 0;

export function getActiveRequests() {
    return activeRequests;
}

export function drainMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
) {
    if (isShuttingDown()) {
        return res.status(503).json({
            message: "Server shutting down"
        });
    }

    activeRequests++;

    let released = false;

    function release() {
        if (released) return;

        released = true;
        activeRequests--;
    }

    res.once("finish", release);
    res.once("close", release);

    next();
}