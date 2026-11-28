import { prisma } from "../config/database";

export async function findByEmail(email: string) {
    return prisma.user.findUnique({
        where: { email }
    });
}

export async function create(
    name: string,
    email: string,
    passwordHash: string
) {
    return prisma.user.create({
        data: {
            name,
            email,
            passwordHash
        },
        select: {
            id: true,
            name: true,
            email: true,
            createdAt: true
        }
    });
}

export async function findById(id: number) {
    return prisma.user.findUnique({
        where: { id },
        select: {
            id: true,
            name: true,
            email: true,
            createdAt: true
        }
    });
}

export async function revokeByTokenHash(tokenHash: string) {
    return prisma.session.updateMany({
        where: {
            tokenHash,
            revokedAt: null
        },
        data: {
            revokedAt: new Date()
        }
    });
}