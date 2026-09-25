import { Request, Response } from "express";
import { Articles, Register, Follow, ArticleFavorite } from "../models";
import { Op } from "sequelize";
import { articleSlugSchema } from "../validators/article.validator";
import { ArticleConstants, cannotBeBlankConstants, InternalServerErrorConstants, authConstants } from "../utils/constants";
import { getAuthenticatedUser } from "../utils/auth";
import {
    generateUniqueSlug,
    getZodFieldErrors,
    sendError,
    sendSuccess,
    serializeArticle,
} from "../utils/helpers";
import sequelize from "../config/database";

const MAX_PAGE_SIZE = 100;

const parsePaginationValue = (
    value: unknown,
    defaultValue: number
): number | undefined => {
    const parsedValue = value === undefined ? defaultValue : Number(value);

    if (!Number.isInteger(parsedValue) || parsedValue < 0) {
        return undefined;
    }

    return parsedValue;
};

export const getArticles = async (
    req: Request,
    res: Response
) => {
    try {
        const {
            author,
            limit = "20",
            offset = "0"
        } = req.query;

        const articleWhere: any = {};
        const authorWhere: any = {};

        if (author) {
            authorWhere.username = author;
        }

        const parsedLimit = parsePaginationValue(limit, 20);
        const parsedOffset = parsePaginationValue(offset, 0);

        if (
            parsedLimit === undefined ||
            parsedOffset === undefined ||
            parsedLimit > MAX_PAGE_SIZE
        ) {
            return sendError(res, 422, {
                errors: {
                    pagination: [authConstants.IS_INVALID],
                },
            });
        }

        const { rows, count } = await Articles.findAndCountAll({
            where: articleWhere,

            include: [
                {
                    model: Register,
                    as: "author",
                    attributes: ["username", "bio", "image"],

                    ...(author
                        ? {
                            where: authorWhere,
                            required: true
                        }
                        : {})
                }
            ],

            limit: parsedLimit,
            offset: parsedOffset,

            order: [["createdAt", "DESC"]],
        });

        const responseArticles = rows.map((article) => {
            if (!article.author) {
                throw new Error(ArticleConstants.ARTICLE_AUTHOR_NOT_FOUND);
            }

            return serializeArticle(article, article.author, false, false);
        });

        return sendSuccess(res, 200, {
            articles: responseArticles,
            articlesCount: count,
        });

    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};

export const createArticles = async (req: Request, res: Response) => {
    try {
        const author = await getAuthenticatedUser(
            req,
            res
        );

        if (!author) {
            return;
        }

        const articleData = req.body?.article;

        if (!articleData || typeof articleData !== "object") {
            return sendError(res, 422, {
                errors: {
                    article: [authConstants.IS_REQUIRED],
                },
            });
        }

        const { title, description, body, tagList = [] } = articleData;

        if (
            typeof title !== "string" ||
            !title.trim() ||
            typeof description !== "string" ||
            !description.trim() ||
            typeof body !== "string" ||
            !body.trim() ||
            !Array.isArray(tagList) ||
            tagList.some((tag) => typeof tag !== "string")
        ) {
            return sendError(res, 422, { errors: { title: [cannotBeBlankConstants.CANNOT_BE_BLANK], description: [cannotBeBlankConstants.CANNOT_BE_BLANK], body: [cannotBeBlankConstants.CANNOT_BE_BLANK], tagList: [cannotBeBlankConstants.CANNOT_BE_BLANK] } })
        }

        const slug = await generateUniqueSlug(title);

        const createdArticle = await Articles.create({
            title: title,
            description: description,
            body: body,
            tagList: tagList,
            slug: slug,
            authorId: author.id,
            favoritesCount: 0
        })

        return sendSuccess(res, 201, {
            article: serializeArticle(createdArticle, author, false, false, true),
        })
    } catch (error) {
        return sendError(res, 500, { message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR });
    }
}

export const getArticleFeed = async (
    req: Request,
    res: Response
) => {
    try {
        const currentUser = await getAuthenticatedUser(req, res);

        if (!currentUser) {
            return;
        }

        const limit = parsePaginationValue(req.query.limit, 20);
        const offset = parsePaginationValue(req.query.offset, 0);

        if (
            limit === undefined ||
            offset === undefined ||
            limit > MAX_PAGE_SIZE
        ) {
            return sendError(res, 422, {
                errors: {
                    pagination: [authConstants.IS_INVALID],
                },
            });
        }

        const follows = await Follow.findAll({
            where: {
                followerId: Number(currentUser.id),
            },
            attributes: ["followingId"],
        });

        const followingIds = follows.map(
            (follow) => follow.followingId
        );

        const { rows, count } = await Articles.findAndCountAll({
            where: {
                authorId: {
                    [Op.in]: followingIds,
                },
            },

            include: [
                {
                    model: Register,
                    as: "author",
                    attributes: ["username", "bio", "image"],
                },
            ],

            limit,
            offset,

            order: [["createdAt", "DESC"]],
        });

        const responseArticles = rows.map((article) => {
            if (!article.author) {
                throw new Error(ArticleConstants.ARTICLE_AUTHOR_NOT_FOUND);
            }

            return serializeArticle(article, article.author, false, true);
        });

        return sendSuccess(res, 200, {
            articles: responseArticles,
            articlesCount: count,
        });

    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};

export const getArticleById = async (req: Request, res: Response) => {
    try {
        const { slug } = req.params;

        if (!slug) {
            return sendError(res, 422, {
                errors: {
                    slug: [authConstants.IS_MISSING],
                },
            });
        }

        const article = await Articles.findOne({
            where: {
                slug,
            },
            include: [
                {
                    model: Register,
                    as: "author",
                    attributes: ["username", "bio", "image"],
                },
            ],
        });

        if (!article) {
            return sendError(res, 404, {
                errors: {
                    article: [authConstants.NOT_FOUND],
                },
            });
        }

        if (!article.author) {
            return sendError(res, 500, {
                message: ArticleConstants.ARTICLE_AUTHOR_NOT_FOUND,
            });
        }

        let favorited = false;
        const authHeader = req.headers.authorization;

        if (authHeader && authHeader.startsWith("Token ")) {
            const token = authHeader.replace("Token ", "").trim();
            const userId = Number(token);

            if (Number.isInteger(userId)) {
                const user = await Register.findByPk(userId);

                if (user) {
                    const favorite = await ArticleFavorite.findOne({
                        where: {
                            articleId: article.id,
                            userId: user.id,
                        },
                    });

                    favorited = Boolean(favorite);
                }
            }
        }

        return sendSuccess(res, 200, {
            article: serializeArticle(article, article.author, favorited, false, true),
        });
    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
}

export const updateArticle = async (
    req: Request,
    res: Response
) => {
    try {
        const user = await getAuthenticatedUser(req, res);

        if (!user) {
            return;
        }

        const { slug } = req.params;

        const article = await Articles.findOne({
            where: { slug },
        });

        if (!article) {
            return sendError(res, 404, {
                errors: {
                    article: [authConstants.NOT_FOUND],
                },
            });
        }

        if (article.authorId !== user.id) {
            return sendError(res, 403, {
                errors: {
                    article: [authConstants.FORBIDDEN],
                },
            });
        }

        const articleData = req.body?.article;

        if (!articleData || typeof articleData !== "object") {
            return sendError(res, 422, {
                errors: {
                    article: [authConstants.IS_REQUIRED],
                },
            });
        }

        const {
            title,
            description,
            body,
            tagList,
        } = articleData;

        if (
            (title !== undefined &&
                (typeof title !== "string" || !title.trim())) ||
            (description !== undefined &&
                (typeof description !== "string" || !description.trim())) ||
            (body !== undefined &&
                (typeof body !== "string" || !body.trim())) ||
            (tagList !== undefined &&
                (!Array.isArray(tagList) ||
                    tagList.some((tag) => typeof tag !== "string")))
        ) {
            return sendError(res, 422, {
                errors:
                {
                    title: [cannotBeBlankConstants.CANNOT_BE_BLANK],
                    description: [cannotBeBlankConstants.CANNOT_BE_BLANK],
                    body: [cannotBeBlankConstants.CANNOT_BE_BLANK],
                    tagList: [cannotBeBlankConstants.CANNOT_BE_BLANK]
                }
            })
        }

        if (title !== undefined) {
            article.title = title;
            article.slug = await generateUniqueSlug(title, article.id);
        }

        if (description !== undefined) {
            article.description = description;
        }

        if (body !== undefined) {
            article.body = body;
        }

        if (tagList !== undefined) {
            article.tagList = tagList;
        }

        await article.save();

        return sendSuccess(res, 200, {
            article: serializeArticle(article, user, false, false, true),
        });

    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};

export const deleteArticle = async (
    req: Request,
    res: Response
) => {
    try {
        const user = await getAuthenticatedUser(req, res);

        if (!user) {
            return;
        }

        const { slug } = req.params;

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

        if (article.authorId !== user.id) {
            return sendError(res, 403, {
                errors: {
                    article: [authConstants.FORBIDDEN],
                },
            });
        }

        await article.destroy();

        return sendSuccess(res, 204);

    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};

export const favoriteArticle = async (
    req: Request,
    res: Response
) => {
    try {
        const validation = articleSlugSchema.safeParse(req.params);
        if (!validation.success) {
            return sendError(res, 422, {
                errors: {
                    slug: getZodFieldErrors(validation.error, "slug"),
                },
            });
        }

        const { slug } = validation.data;
        const user = await getAuthenticatedUser(req, res);

        if (!user) {
            return;
        }

        const article = await Articles.findOne({
            where: {
                slug,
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
        });

        if (!article) {
            return sendError(res, 404, {
                errors: {
                    article: [authConstants.NOT_FOUND],
                },
            });
        }

        await sequelize.transaction(async (transaction) => {
            const [_favorite, created] =
                await ArticleFavorite.findOrCreate({
                    where: {
                        articleId: article.id,
                        userId: user.id,
                    },
                    defaults: {
                        articleId: article.id,
                        userId: user.id,
                    },
                    transaction,
                });

            if (created) {
                await article.increment("favoritesCount", { transaction });
            }

            await article.reload({ transaction });
        });

        if (!article.author) {
            return sendError(res, 500, {
                message: ArticleConstants.ARTICLE_AUTHOR_NOT_FOUND,
            });
        }

        return sendSuccess(res, 200, {
            article: serializeArticle(article, article.author, true, false, true),
        });

    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};

export const unfavoriteArticle = async (
    req: Request,
    res: Response
) => {
    try {
        const validation = articleSlugSchema.safeParse(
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
        const user = await getAuthenticatedUser(req, res);

        if (!user) {
            return;
        }
        const article = await Articles.findOne({
            where: {
                slug,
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
        });

        if (!article) {
            return sendError(res, 404, {
                errors: {
                    article: [authConstants.NOT_FOUND],
                },
            });
        }

        const favorite = await ArticleFavorite.findOne({
            where: {
                articleId: article.id,
                userId: user.id,
            },
        });

        if (favorite) {
            await sequelize.transaction(async (transaction) => {
                await favorite.destroy({ transaction });
                await article.decrement("favoritesCount", { transaction });
                await article.reload({ transaction });
            });
        }

        if (!article.author) {
            return sendError(res, 500, {
                message: ArticleConstants.ARTICLE_AUTHOR_NOT_FOUND,
            });
        }

        return sendSuccess(res, 200, {
            article: serializeArticle(article, article.author, false, false, true),
        });

    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};