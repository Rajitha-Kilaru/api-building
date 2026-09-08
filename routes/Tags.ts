import { Router } from "express";
import { getTags } from "../controllers/Tags";

const router = Router();

router.get("/tags", getTags);

export default router;