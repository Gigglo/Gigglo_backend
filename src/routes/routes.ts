import { Router } from "express";
import { validateid } from "../middlewares/validateid";
import { alljobs, claimJob, createJob, deletejob, getCursorJobs, getjobbyid, updatejob } from "../controllers/controller";
import { authenticate } from "../middlewares/auth";
import { rateLimit } from "../middlewares/ratelimit";

const jobrouter = Router();

jobrouter.get("/", authenticate, rateLimit("browse", 100, 60, "fixed"), alljobs);
jobrouter.get("/cursor", authenticate, rateLimit("browse", 100, 60, "fixed"), getCursorJobs);
jobrouter.post("/", authenticate, rateLimit("create-job", 10, 3600, "token"), createJob);
jobrouter.get("/:id", authenticate, rateLimit("browse", 100, 60, "fixed"), validateid, getjobbyid);
jobrouter.patch("/:id", authenticate, rateLimit("write-job", 30, 60, "token"), validateid, updatejob);
jobrouter.delete("/:id", authenticate, rateLimit("write-job", 30, 60, "token"), validateid, deletejob);
jobrouter.patch("/:id/claim", authenticate, rateLimit("claim-job", 20, 60, "token"), validateid, claimJob);


export default jobrouter;