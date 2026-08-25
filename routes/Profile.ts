import { Router } from "express";
import { createFollowUser, deleteFollowUser, getProfile, } from "../controllers/Profile";

const router = Router();

router.get("/profiles/:username", getProfile);
router.post("/profiles/:username/follow", createFollowUser);
router.delete("/profiles/:username/follow", deleteFollowUser);

export default router;