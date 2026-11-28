import { type Request, type Response } from "express";
import { login as loginService, register as registerService, getMe as getMeService, refresh as refreshService, logout as logoutservicee } from "../service/authService";
import { findByEmail } from "../repositories/userRepositery";
import { AppError } from "../utils/apperror";
import { refreshCookieOptions } from "../config/cookie";

export async function register(
    req: Request,
    res: Response
) {
    // Extract name, email, password from req.body
    const { name, email, password } = req.body ?? {};
    // Call and await AuthService.register()
    const user = await registerService(name, email, password);
    // Return status 201 and the created user
    return res.status(201).json({
        success: true,
        message: "created successfully",
        data: user
    });
}  


export async function login(
    req: Request,
    res: Response
) {
    // Extract email and password
    const { email, password } = req.body ?? {};

    // Await AuthService.login()
    const datauserr = await loginService(email, password);

    //cookie praser
    res.cookie("refreshToken", datauserr.refreshToken, {
        ...refreshCookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.set("Cache-Control", "no-store");

    // Return status 200 and result
    return res.status(200).json({
        success: true,
        message: "Login successful",
        data: datauserr
    }); 
}

export async function getMe(
    req: Request,
    res: Response
) {
    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const id = req.user.id;

    const user = await getMeService(id);

    return res.status(200).json({
        success: true,
        data: user,
        message: "Fetched successfully"
    });
}


export async function refresh(
    req: Request,
    res: Response
) {
    const token = req.cookies?.refreshToken;

    const result = await refreshService(token);

    res.cookie("refreshToken", result.refreshToken, {
        ...refreshCookieOptions,
        maxAge: Math.max(
            0,
            result.expiresAt.getTime() - Date.now()
        )
    });

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
        success: true,
        data: {
            accessToken: result.accessToken
        },
        message: "Token refreshed successfully"
    });
}

export async function logout(
    req: Request,
    res: Response
) {
    // 1. Extract refreshToken from req.cookies
    const token = req.cookies?.refreshToken;

    // 2. Await AuthService.logout()
    await logoutservicee(token);

    // 3. Clear the refresh cookie
    res.clearCookie("refreshToken", refreshCookieOptions);

    // 4. Return status 204
    return res.status(204).send();
}