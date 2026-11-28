import { NextFunction,Request,Response } from "express";

export const logger = ((req:Request, res:Response, next:NextFunction) => {
    const start = performance.now();

    res.on("finish", () => {
        const duration = performance.now() - start;
        const time = new Date().toISOString();
        const method = req.method;
        const url = req.originalUrl;
        const code = res.statusCode;

        console.log(
            `[${time}] ${method} ${url} ${code} ${duration.toFixed(2)}ms`
        );
    });

    next();
});