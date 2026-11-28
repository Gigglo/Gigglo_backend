import { prisma } from "../config/database";

export async function create(
    userId: number,
    tokenHash: string,
    expiresAt: Date
) {
    // Create a session in PostgreSQL
    return prisma.session.create({
        data: {
            userId,
            tokenHash,
            expiresAt
        }
    });

}

export async function findByTokenHash(
    tokenHash: string
) {
    // Find session using its unique tokenHash
    return prisma.session.findUnique({
        where: { tokenHash }
    });
}

export async function revoke(id: string) {
    // Set revokedAt to the current date
    return prisma.session.update({
        where: { id },
        data: { revokedAt: new Date() }
    });
}

export async function rotate(
    oldTokenHash: string,
    newTokenHash: string
) {
    const result = await prisma.session.updateMany({
        where: {
            tokenHash: oldTokenHash,
            revokedAt: null,
            expiresAt: {
                gt: new Date()
            }
        },
        data: {
            tokenHash: newTokenHash
        }
    });

    return result.count === 1;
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