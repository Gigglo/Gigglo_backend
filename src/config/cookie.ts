import { CookieOptions } from "express";
import { env } from "./env";

export const refreshCookieOptions: CookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/auth"
};