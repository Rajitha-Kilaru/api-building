import { Router } from "express";
import createLoginUsers from "../controllers/Login";

const router = Router();

router.post("/users/login", createLoginUsers);

export default router;