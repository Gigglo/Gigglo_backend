import { type Request, type Response } from "express";
import { AppError } from "../utils/apperror";
import { alljobs as getAllJobsService, claimjob as claimJobService, createjob, cursorJobs as cursorJobsService, findjobbyid, updatejob as updateJobService, deletejob as deleteService } from "../service/service";

export async function getjobbyid(req: Request, res: Response){
    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const id = Number(req.params.id);
    const job = await findjobbyid(id);

    res.status(200).json({
        success: true,
        data: job
    });
}

export async function claimJob(
    req: Request,
    res: Response
) {
    // Extract ID from req.params
    const id = Number(req.params.id);

    // Call and await the service
    await claimJobService(id);

    // Return 200 with success message
    res.status(200).json({
        success: true,
        message: "Job claimed successfully"
    });
}

export async function createJob(req: Request, res: Response) {
    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const { title, budget } = req.body ?? {};

    if (typeof title !== "string" || title.trim() === "") {
        throw new AppError("Invalid title", 400);
    }

    if (!Number.isFinite(budget) || budget <= 0) {
        throw new AppError("Invalid budget", 400);
    }

    const newjob = await createjob(title, budget, req.user.id);

    res.status(201).json({
        success: true,
        message: "Job created successfully",
        data:newjob
    });
}

export async function deletejob(req: Request, res: Response){
    if (!req.user) {
        throw new AppError("Unauthorized", 401);
    }

    const id = Number(req.params.id);

    await deleteService(id, req.user.id);
    res.status(200).json({
        success:true,
    })

}


export async function updatejob(req: Request, res: Response){
    const id = Number(req.params.id);
    const { title, budget } = req.body ?? {};

    const job = await updateJobService(id, title, budget);

    res.status(200).json({
        success: true,
        data: job
    });
}

export async function alljobs(req: Request, res: Response){
    const page = req.query.page !== undefined ? Number(req.query.page) : 1;
    const limit = req.query.limit !== undefined ? Number(req.query.limit) : 10;
    const minBudget = req.query.minBudget !== undefined ? Number(req.query.minBudget) : undefined;

    if (minBudget !== undefined && (!Number.isFinite(minBudget) || minBudget < 0)) {
        throw new AppError("Invalid minBudget", 400);
    }

    const jobs = await getAllJobsService(page, limit, minBudget);
    res.status(200).json({
        success: true,
        data: jobs
    });
}

export async function getCursorJobs(req: Request, res: Response) {
    const limit = req.query.limit !== undefined ? Number(req.query.limit) : 10;
    const cursor = req.query.cursor !== undefined ? Number(req.query.cursor) : undefined;

    const result = await cursorJobsService(limit, cursor);
    res.status(200).json({
        success: true,
        ...result
    });
}