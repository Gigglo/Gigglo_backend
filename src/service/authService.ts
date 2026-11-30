import * as UserRepository from "../repositories/userRepositery";
import { hashPassword } from "../utils/authUtlis";
import { AppError } from "../utils/apperror";
import { Prisma } from "../generated/prisma/client";
import { verifyPassword } from "../utils/authUtlis";
import { generateAccessToken } from "../utils/JWTutil";
import * as SessionRepository from "../repositories/session";
import { generateRefreshToken, hashToken } from "../utils/token";
import { enqueueWelcomeEmail } from "../queue/emailqueue";
import { enqueueWelcomeNotification } from "../queue/notificationqueue";




export async function register(name:string, email:string, password:string){
    //validate input
    if(typeof name !== "string" || typeof email !== "string" || typeof password !== "string"){
        throw new AppError("invalid format",400)
    }
    //throw error if found esisting
    name = name.trim();
    email = email.trim().toLowerCase();

    if(!name || name.length > 100){
        throw new AppError("invalid name format",400);
    }
    if(!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
        throw new AppError("invalid email format",400)
    }

    if(password.length < 6 || password.length > 200){
        throw new AppError("invalid password format", 400)
    }

    const existing = await UserRepository.findByEmail(email);

    if(existing){
        throw new AppError("already exists",400);
    }
    //create password hash 
    const passwordHash = await hashPassword(password);

    let user;

    //try and catch the create user from user repo
    try {
        user = await UserRepository.createWithOutbox(name, email, passwordHash);
    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            throw new AppError("Email already registered", 409);
        }

        throw error;
    }

    try {
        await enqueueWelcomeNotification(user.id);
    } catch (err) {
        console.warn("Failed to enqueue welcome notification:", err);
    }

    return user;
}

export async function login(email:string, password:string){

    //validate input
    if(typeof email !== "string" || typeof password !== "string"){
        throw new AppError("invaild details",400);
    }

    email = email.trim().toLocaleLowerCase();


    if (!email || email.length > 254 ||
        !password || password.length > 128) {
        throw new AppError("Invalid input", 400);
    }


    //find user by email
    const user = await UserRepository.findByEmail(email);
    if(!user){
        throw new AppError("no user exists",400)
    }




    //veryify passwod
    const valid = await verifyPassword(password,user.passwordHash);
    if(!valid){
        throw new AppError("invalid credentials",400)
    }
    const token = generateAccessToken(user.id); 
    const refreshToken = generateRefreshToken();
    const tokenhash = hashToken(refreshToken);
    const expiresAt = new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
    );
    await SessionRepository.create(
        user.id,
        tokenhash,
        expiresAt
    );
    //return access token
    return{
        token,
        refreshToken,
        user:{
            id:user.id,
            name:user.name,
            email:user.email
        }
    }
}

export async function getMe(id: number) {
    const user = await UserRepository.findById(id);

    if (!user) {
        throw new AppError("User not found", 404);
    }

    return user;
}

export async function refresh(refreshToken: string) {
    if (
        typeof refreshToken !== "string" ||
        !/^[a-f0-9]{64}$/.test(refreshToken)
    ) {
        throw new AppError("Invalid refresh token", 401);
    }

    const oldHash = hashToken(refreshToken);

    const session =
        await SessionRepository.findByTokenHash(oldHash);

    if (
        !session ||
        session.revokedAt ||
        session.expiresAt <= new Date()
    ) {
        throw new AppError("Invalid or expired session", 401);
    }

    const newRefreshToken = generateRefreshToken();
    const newHash = hashToken(newRefreshToken);

    const rotated = await SessionRepository.rotate(
        oldHash,
        newHash
    );

    if (!rotated) {
        throw new AppError("Invalid or expired session", 401);
    }

    const accessToken = generateAccessToken(session.userId);

    return {
        accessToken,
        refreshToken: newRefreshToken,
        expiresAt: session.expiresAt
    };
}

export async function logout(token: string) {
    if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        return;
    }

    await SessionRepository.revokeByTokenHash(
        hashToken(token)
    );
}