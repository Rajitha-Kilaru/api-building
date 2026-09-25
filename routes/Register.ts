import { Router } from "express";
import  createRegisterUsers  from "../controllers/Register";

const router = Router();

router.post("/users", createRegisterUsers);

export default router;