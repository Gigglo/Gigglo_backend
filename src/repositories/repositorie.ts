import { prisma } from "../config/database";

export async function findById(id: number) {
    return prisma.job.findUnique({
        where: { id }
    });
}


export async function findAll(page:number,limit:number, minBudget?: number) {
    const where = {
        budget: minBudget === undefined ? undefined : {gte:minBudget}
    };

    const jobs = await prisma.job.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: {id:"desc"},
        include:{
            client:{
                select:{
                    id:true,
                    name:true
                }
            }
        }
    });
    return jobs;
}

export async function countJobs(
    minBudget?: number
) {
    return prisma.job.count({
        where: {
            budget: minBudget === undefined
                ? undefined
                : { gte: minBudget }
        }
    });
}

export async function create(title: string, budget: number, clientId:number) {
    return prisma.job.create({
        data: { title: title.trim(), budget, clientId }
    });
}

export async function update(id: number, title?: string, budget?: number) {
    const existing = await findById(id);
    if (!existing) return null;

    return prisma.job.update({
        where: { id },
        data: {
            ...(title !== undefined ? { title: title.trim() } : {}),
            ...(budget !== undefined ? { budget } : {})
        }
    });
}

export async function remove(
    id: number,
    clientId: number
) {
    const result = await prisma.job.deleteMany({
        where: {
            id,
            clientId
        }
    });

    return result.count === 1;
}

export async function claimJob(id: number) {
    const result = await prisma.job.updateMany({
        where: {
            id,
            status: "OPEN"
        },
        data: {
            status: "IN_PROGRESS"
        }
    });

    return result.count === 1;
}

export async function findByCursor(
    limit: number,
    cursor?: number
) {
    return prisma.job.findMany({
        where: cursor === undefined
            ? {}
            : { id: { lt: cursor } },

        take: limit + 1,

        orderBy: {
            id: "desc"
        },

        include: {
            client: {
                select: {
                    id: true,
                    name: true
                }
            }
        }
    });
}