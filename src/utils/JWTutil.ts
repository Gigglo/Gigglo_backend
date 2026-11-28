import * as jwt from "jsonwebtoken";
import { env } from "../config/env";

export function generateAccessToken(userId: number) {
    return jwt.sign(
        {},
        env.JWT_ACCESS_SECRET,
        {
            algorithm: "HS256",
            subject: String(userId),
            expiresIn: "15m",
            issuer: "gigglo",
            audience: "gigglo-api"
        }
    );
}

export function verifyAccessToken(token: string) {
    return jwt.verify(
        token,
        env.JWT_ACCESS_SECRET,
        {
            algorithms: ["HS256"],
            issuer: "gigglo",
            audience: "gigglo-api"
        }
    );
}   