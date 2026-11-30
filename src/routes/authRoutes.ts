import { Router } from "express";
import { getMe, login, logout, refresh, register } from "../controllers/authController";
import { authenticate } from "../middlewares/auth";
import { rateLimit } from "../middlewares/ratelimit";



const authRouter = Router();

authRouter.post("/register", rateLimit("register", 5, 60, "sliding"), register);
authRouter.post("/login", rateLimit("login", 5, 60, "sliding"), login);
authRouter.get("/me", authenticate, rateLimit("auth-me", 60, 60, "sliding"), getMe);
authRouter.post("/refresh", rateLimit("refresh", 20, 60, "sliding"), refresh);
authRouter.post("/logout", logout);

export default authRouter