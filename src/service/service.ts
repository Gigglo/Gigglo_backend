import { AppError } from "../utils/apperror";
import { findAll, findById, create, update, remove, claimJob, countJobs, findByCursor } from "../repositories/repositorie";
import { getGeneration } from "../cache/generation";
import { CacheKeys } from "../cache/keys";
import { getCache, setCache } from "../cache/cache";
import { singleFlight } from "../cache/singleFlight";

type CachedJob =
    | { found: true; data: JobDetails }
    | { found: false };


export async function alljobs(
    page: number,
    limit: number,
    minBudget?: number
) {

    if(!Number.isSafeInteger(page) || page < 1){
        throw new AppError("invalid page",400);
    }

    if(!Number.isInteger(limit) || limit < 1 || limit > 100){
        throw new AppError("invalid limit", 400);
    }

    if(minBudget !== undefined && (!Number.isInteger(minBudget) || minBudget > 2147483647)){
        throw new AppError("offset is too large", 400);
    }

    const generation = await getGeneration();

    const key = generation ? CacheKeys.jobs(generation,page,limit,minBudget) : null;

    if(key){
        const cached = await getCache(key);
        if(cached !== null){
            console.log("cache hit");
            return cached;
        }
    }

    const [jobs, total] = await Promise.all([
        findAll(page, limit, minBudget),
        countJobs(minBudget)
    ]);

    const result = {
        jobs,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNext: page * limit < total,
            hasPrevious: page > 1
        }
    };

    if (key) {
        await setCache(key, result, 30);
    }

    return result;
}

type JobDetails = NonNullable<Awaited<ReturnType<typeof findById>>>;

export async function findjobbyid(id: number) {
    const key = CacheKeys.job(id);

    const cached = await getCache<CachedJob>(key);

    if (cached !== null) {
        if (!cached.found) {
            throw new AppError("Job not found", 404);
        }

        return cached.data;
    }

    return singleFlight(key, async () => {
        const cachedAgain = await getCache<CachedJob>(key);

        if (cachedAgain !== null) {
            if (!cachedAgain.found) {
                throw new AppError("Job not found", 404);
            }

            return cachedAgain.data;
        }

        const job = await findById(id);

        if (!job) {
            await setCache(key, { found: false }, 10);

            throw new AppError("Job not found", 404);
        }

        await setCache(key, {
            found: true,
            data: job
        }, 60);

        return job;
    });
}

export async function createjob(
    title: string,
    budget: number,
    clientId: number
) {
    if (
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 255
    ) {
        throw new AppError("Invalid title", 400);
    }

    if (
        !Number.isInteger(budget) ||
        budget <= 0 ||
        budget > 2147483647
    ) {
        throw new AppError("Invalid budget", 400);
    }

    return create(
        title.trim(),
        budget,
        clientId
    );
}

export async function updatejob(id: number, title?: string, budget?: number){

    if (title === undefined && budget === undefined) {
        throw new AppError("invalid",400);
    }

    if (title !== undefined &&
        (typeof title !== "string" || title.trim() === "")) {
        throw new AppError("invalid",400);
    }

    if (budget !== undefined &&
        (!Number.isFinite(budget) || budget <= 0)) {
        throw new AppError("invalid",400);
    }

    const updated = await update(id, title, budget);
    if (!updated) {
        throw new AppError("job not found", 404);
    }
    return updated;

}

export async function deletejob(
    id: number,
    userId: number
) {
    const deleted = await remove(
        id,
        userId
    );

    if (!deleted) {
        throw new AppError("Job not found", 404);
    }
}

export async function claimjob(id: number) {
    const claimed = await claimJob(id);
    if (!claimed) {
        throw new AppError("Job does not exist or is no longer open", 409);
    }
}

export async function cursorJobs(
    limit: number,
    cursor?: number
) {
    if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
    ) {
        throw new AppError("Invalid limit", 400);
    }

    if (
        cursor !== undefined &&
        (!Number.isInteger(cursor) ||
         cursor < 1 ||
         cursor > 2147483647)
    ) {
        throw new AppError("Invalid cursor", 400);
    }

    const generation = await getGeneration();
    const key = generation ? CacheKeys.feed(generation,limit, cursor) : null;
    if(key){
        const cached = await getCache(key);
        if(cached !== null){
            console.log("cache hit");
            return cached;
        }
    }

    const jobs = await findByCursor(
        limit,
        cursor
    );

    const hasNext = jobs.length > limit;

    const data = jobs.slice(0, limit);

    const result =  {
        data,
        hasNext,
        nextCursor: hasNext
            ? data[data.length - 1].id
            : null
    };

    if(key){
        await setCache(key,result,30);
    }

    return result;
}