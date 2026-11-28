import express,{ NextFunction,Request,Response } from "express";
import { AppError } from "../utils/apperror";

export const validateid = (express.json());
const PORT = 3000;

function validateId(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new AppError("Invalid job ID", 400);
    }
    next();
}