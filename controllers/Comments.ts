import { Request, Response } from "express";
import { Articles, Comment, Register } from "../models";
import { getAuthenticatedUser } from "../utils/auth"
import {
    getCommentsParamsSchema,
    createCommentParamsSchema,
    createCommentBodySchema,
    deleteCommentParamsSchema,
} from "../validators/comment.validator";
import { authConstants, InternalServerErrorConstants, cannotBeBlankConstants } from "../utils/constants";
import {
    getZodFieldErrors,
    sendError,
    sendSuccess,
    serializeComment,
} from "../utils/helpers";

export const getComments = async (
    req: Request,
    res: Response
) => {
    try {
        const validation = getCommentsParamsSchema.safeParse(
            req.params
        );

        if (!validation.success) {
            return sendError(res, 422, {
                errors: {
                    slug: getZodFieldErrors(validation.error, "slug"),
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
            return sendError(res, 404, {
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

        const formattedComments = comments.map((comment) => {
            return serializeComment(comment, comment.author);
        });

        return sendSuccess(res, 200, {
            comments: formattedComments,
        });
    } catch (error) {
        return sendError(res, 500, {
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
            return sendError(res, 422, {
                errors: {
                    slug: getZodFieldErrors(paramsValidation.error, "slug"),
                },
            });
        }

        const { slug } = paramsValidation.data;

        const bodyValidation =
            createCommentBodySchema.safeParse(req.body);

        if (!bodyValidation.success) {
            return sendError(res, 422, {
                errors: {
                    body: [cannotBeBlankConstants.CANNOT_BE_BLANK],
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
            return sendError(res, 404, {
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

        return sendSuccess(res, 201, {
            comment: serializeComment(comment, user),
        });
    } catch (error) {
        return sendError(res, 500, {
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
            return sendError(res, 422, {
                errors: {
                    slug: getZodFieldErrors(validation.error, "slug"),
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
            return sendError(res, 404, {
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
            return sendError(res, 404, {
                errors: {
                    comment: [authConstants.NOT_FOUND],
                },
            });
        }

        if (comment.authorId !== user.id) {
            return sendError(res, 403, {
                errors: {
                    comment: [authConstants.FORBIDDEN],
                },
            });
        }

        await comment.destroy();

        return sendSuccess(res, 204);
    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};