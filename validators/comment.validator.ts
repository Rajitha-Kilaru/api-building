import { z } from "zod";

export const getCommentsParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
});

export const createCommentParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
});

export const createCommentBodySchema = z.object({
  comment: z.object({
    body: z.string().min(1, "can't be blank"),
  }),
});

export const deleteCommentParamsSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
  id: z.coerce.number().int().positive("Comment id must be a positive integer"),
});