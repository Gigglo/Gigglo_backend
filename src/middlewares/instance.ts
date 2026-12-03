import os from "node:os";
import type {
    Request,
    Response,
    NextFunction
} from "express";

export function instanceMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
) {
    res.setHeader("X-Instance-ID", os.hostname());
    next();
}