import { Request, Response } from "express";
import { Articles, Comment, Register } from "../models";
import { getAuthenticatedUser } from "../utils/auth"
import {
    getCommentsParamsSchema,
    createCommentParamsSchema,
    createCommentBodySchema,
    deleteCommentParamsSchema,
} from "../validators/comment.validator";
import { z } from "zod";
import { authConstants, InternalServerErrorConstants } from "../utils/constants";

export const getComments = async (
    req: Request,
    res: Response
) => {
    try {
        const validation = getCommentsParamsSchema.safeParse(
            req.params
        );

        if (!validation.success) {
            return res.status(422).json({
                errors: {
                    slug: z.treeifyError(validation.error).properties?.slug?.errors ?? [],
                },
            });
        }

        const { slug } = validation.data;

        const article = await Articles.findOne({
            where: {
                slug,
            },
        });

        if (!article) {
            return res.status(404).json({
                errors: {
                    article: [authConstants.NOT_FOUND],
                },
            });
        }

        const comments = await Comment.findAll({
            where: {
                articleId: article.id,
            },
            include: [
                {
                    model: Register,
                    as: "author",
                    attributes: [
                        "username",
                        "bio",
                        "image",
                    ],
                },
            ],
            order: [["createdAt", "DESC"]],
        });

        const formattedComments = comments.map(
            (comment) => ({
                id: comment.id,
                createdAt: comment.createdAt,
                updatedAt: comment.updatedAt,
                body: comment.body,

                author: {
                    username: comment.author?.username,
                    bio: comment.author?.bio,
                    image: comment.author?.image,
                    following: false,
                },
            })
        );

        return res.status(200).json({
            comments: formattedComments,
        });
    } catch (error) {
        return res.status(500).json({
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};

export const createComment = async (
    req: Request,
    res: Response
) => {
    try {
        const paramsValidation =
            createCommentParamsSchema.safeParse(
                req.params
            );

        if (!paramsValidation.success) {
            return res.status(422).json({
                errors: {
                    slug: z.treeifyError(paramsValidation.error).properties?.slug?.errors ?? [],
                },
            });
        }

        const { slug } = paramsValidation.data;

        const bodyValidation =
            createCommentBodySchema.safeParse(req.body);

        if (!bodyValidation.success) {
            return res.status(422).json({
                errors: {
                    body: ["can't be blank"],
                },
            });
        }

        const { body } =
            bodyValidation.data.comment;

        const user = await getAuthenticatedUser(
            req,
            res
        );

        if (!user) {
            return;
        }

        const article = await Articles.findOne({
            where: {
                slug,
            },
        });

        if (!article) {
            return res.status(404).json({
                errors: {
                    article: [authConstants.NOT_FOUND],
                },
            });
        }

        const comment = await Comment.create({
            body,
            articleId: article.id,
            authorId: user.id,
        });

        return res.status(201).json({
            comment: {
                id: comment.id,
                createdAt: comment.createdAt,
                updatedAt: comment.updatedAt,
                body: comment.body,

                author: {
                    username: user.username,
                    bio: user.bio,
                    image: user.image,
                    following: false,
                },
            },
        });
    } catch (error) {
        return res.status(500).json({
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};

export const deleteComment = async (
    req: Request,
    res: Response
) => {
    try {
        const validation =
            deleteCommentParamsSchema.safeParse(
                req.params
            );

        if (!validation.success) {
            return res.status(422).json({
                errors: {
                    slug: z.treeifyError(validation.error).properties?.slug?.errors ?? [],
                },
            });
        }

        const { slug, id } = validation.data;

        const user = await getAuthenticatedUser(
            req,
            res
        );

        if (!user) {
            return;
        }

        const article = await Articles.findOne({
            where: {
                slug,
            },
        });

        if (!article) {
            return res.status(404).json({
                errors: {
                    article: [authConstants.NOT_FOUND],
                },
            });
        }

        const comment = await Comment.findOne({
            where: {
                id,
                articleId: article.id,
            },
        });

        if (!comment) {
            return res.status(404).json({
                errors: {
                    comment: [authConstants.NOT_FOUND],
                },
            });
        }

        if (comment.authorId !== user.id) {
            return res.status(403).json({
                errors: {
                    comment: [authConstants.FORBIDDEN],
                },
            });
        }

        await comment.destroy();

        return res.status(204).send();
    } catch (error) {
        return res.status(500).json({
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};