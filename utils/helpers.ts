import { Response } from "express";
import { Op } from "sequelize";
import { z } from "zod";
import Articles from "../models/Articles";
import Comment from "../models/Comment";
import Register from "../models/Register";

type ResponseBody = Record<string, unknown>;

export const generateSlug = (title: string): string => {
    return title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-");
};

export const generateUniqueSlug = async (
    title: string,
    excludeArticleId?: number
): Promise<string> => {
    const baseSlug = generateSlug(title);
    let slug = baseSlug;
    let counter = 1;

    while (
        await Articles.findOne({
            where: {
                slug,
                ...(excludeArticleId !== undefined
                    ? { id: { [Op.ne]: excludeArticleId } }
                    : {}),
            },
        })
    ) {
        counter++;
        slug = `${baseSlug}-${counter}`;
    }

    return slug;
};

export const serializeArticle = (
    article: Articles,
    author: Register,
    favorited: boolean,
    following: boolean,
    includeBody = false
) => ({
    slug: article.slug,
    title: article.title,
    description: article.description,
    ...(includeBody ? { body: article.body } : {}),
    tagList: article.tagList,
    createdAt: article.createdAt,
    updatedAt: article.updatedAt,
    favorited,
    favoritesCount: article.favoritesCount,
    author: {
        username: author.username,
        bio: author.bio,
        image: author.image,
        following,
    },
});

export const serializeComment = (
    comment: Comment,
    author?: Register
) => ({
    id: comment.id,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    body: comment.body,
    author: {
        username: author?.username,
        bio: author?.bio,
        image: author?.image,
        following: false,
    },
});

export const serializeUser = (
    user: Register,
    includeProfile = true
) => ({
    email: user.email,
    username: user.username,
    token: String(user.id),
    bio: includeProfile ? user.bio : null,
    image: includeProfile ? user.image : null,
});

export const serializeProfile = (
    profile: Register,
    following: boolean
) => ({
    username: profile.username,
    bio: profile.bio,
    image: profile.image,
    following,
});

export const getZodFieldErrors = (
    error: z.ZodError,
    field: string
) => {
    const tree = z.treeifyError(error) as {
        properties?: Record<string, { errors?: string[] }>;
    };

    return tree.properties?.[field]?.errors ?? [];
};

export const sendSuccess = (
    res: Response,
    statusCode: number,
    body?: ResponseBody
) => {
    if (body === undefined) {
        return res.status(statusCode).send();
    }

    return res.status(statusCode).json(body);
};

export const sendError = (
    res: Response,
    statusCode: number,
    body: ResponseBody
) => res.status(statusCode).json(body);