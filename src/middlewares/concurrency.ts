import type {
    Request,
    Response,
    NextFunction
} from "express";

export function concurrencyLimit(max: number) {
    let active = 0;

    return (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        if (active >= max) {
            res.setHeader("Retry-After", "1");

            return res.status(503).json({
                message: "Server overloaded"
            });
        }

        active++;

        let released = false;

        function release() {
            if (released) return;

            released = true;
            active--;
        }

        res.once("finish", release);
        res.once("close", release);

        next();
    };
}