import { Router } from "express";

import {
  getComments,
  createComment,
  deleteComment,
} from "../controllers/Comments";

const router = Router();

router.get(
  "/articles/:slug/comments",
  getComments
);

router.post(
  "/articles/:slug/comments",
  createComment
);

router.delete(
  "/articles/:slug/comments/:id",
  deleteComment
);

export default router;