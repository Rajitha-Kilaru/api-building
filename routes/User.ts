import { Router } from "express";
import {getUsers, updateUser} from "../controllers/User";

const router = Router();

router.get("/user", getUsers);
router.put("/user", updateUser);

export default router;