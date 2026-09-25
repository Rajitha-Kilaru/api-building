import { z } from "zod";

export const articleSlugSchema = z.object({
    slug: z
        .string()
        .min(1, "slug is required"),
});