import { Request, Response } from "express";
import { Articles, Register, Follow, ArticleFavorite } from "../models";
import { Op } from "sequelize";
import { z } from "zod";
import { articleSlugSchema } from "../validators/article.validator";
import { ArticleConstants, cannotBeBlankConstants, InternalServerErrorConstants, authConstants } from "../utils/constants";
import { getAuthenticatedUser } from "../utils/auth";
import { generateSlug, sendError, sendSuccess } from "../utils/helpers";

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

        const parsedLimit = Number(limit);
        const parsedOffset = Number(offset);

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

            return {
                slug: article.slug,
                title: article.title,
                description: article.description,
                tagList: article.tagList,
                createdAt: article.createdAt,
                updatedAt: article.updatedAt,
                favorited: false,
                favoritesCount: article.favoritesCount,

                author: {
                    username: article.author.username,
                    bio: article.author.bio,
                    image: article.author.image,
                    following: false,
                },
            };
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

        const { title, description, body, tagList = [] } = req.body.article;
        if (!title || !description || !body || !tagList) {
            return sendError(res, 422, { errors: { title: [cannotBeBlankConstants.CANNOT_BE_BLANK], description: [cannotBeBlankConstants.CANNOT_BE_BLANK], body: [cannotBeBlankConstants.CANNOT_BE_BLANK], tagList: [cannotBeBlankConstants.CANNOT_BE_BLANK] } })
        }

        const generateUniqueSlug = async (title: string) => {
            const baseSlug = generateSlug(title);

            let slug = baseSlug;
            let counter = 1;

            while (
                await Articles.findOne({
                    where: { slug },
                })
            ) {
                counter++;
                slug = `${baseSlug}-${counter}`;
            }

            return slug;
        };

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
            article: {
                title: title,
                description: description,
                body: body,
                tagList: tagList,
                slug: slug,
                createdAt: createdArticle.createdAt,
                updatedAt: createdArticle.updatedAt,
                author: {
                    username: author.username,
                    bio: author.bio,
                    image: author.image,
                    following: false,
                },
                favorited: false,
                favoritesCount: 0
            }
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

        const limit = Number(req.query.limit ?? 20);
        const offset = Number(req.query.offset ?? 0);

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

            return {
                slug: article.slug,
                title: article.title,
                description: article.description,
                tagList: article.tagList,
                createdAt: article.createdAt,
                updatedAt: article.updatedAt,
                favorited: false,
                favoritesCount: article.favoritesCount,
                author: {
                    username: article.author.username,
                    bio: article.author.bio,
                    image: article.author.image,
                    following: true,
                },
            };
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
            article: {
                slug: article.slug,
                title: article.title,
                description: article.description,
                body: article.body,
                tagList: article.tagList,
                createdAt: article.createdAt,
                updatedAt: article.updatedAt,
                favorited: favorited,
                favoritesCount: article.favoritesCount,
                author: {
                    username: article.author.username,
                    bio: article.author.bio,
                    image: article.author.image,
                    following: false,
                },
            },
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

        if (title === "" || title === null ||
            description === "" || description === null ||
            body === "" || body === null ||
            tagList !== undefined && !Array.isArray(tagList)) {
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
            article.slug = generateSlug(title);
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
            article: {
                slug: article.slug,
                title: article.title,
                description: article.description,
                body: article.body,
                tagList: article.tagList,
                createdAt: article.createdAt,
                updatedAt: article.updatedAt,
                favorited: false,
                favoritesCount: article.favoritesCount,
                author: {
                    username: user.username,
                    bio: user.bio,
                    image: user.image,
                    following: false,
                },
            },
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
                    slug: z.treeifyError(validation.error).properties?.slug?.errors ?? [],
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
            });

        if (created) {
            await article.increment("favoritesCount");
        }

        await article.reload();

        if (!article.author) {
            return sendError(res, 500, {
                message: ArticleConstants.ARTICLE_AUTHOR_NOT_FOUND,
            });
        }

        return sendSuccess(res, 200, {
            article: {
                slug: article.slug,
                title: article.title,
                description: article.description,
                body: article.body,
                tagList: article.tagList,
                createdAt: article.createdAt,
                updatedAt: article.updatedAt,
                favorited: true,
                favoritesCount: article.favoritesCount,
                author: {
                    username: article.author.username,
                    bio: article.author.bio,
                    image: article.author.image,
                    following: false,
                },
            },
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
                    slug: z.treeifyError(validation.error).properties?.slug?.errors ?? [],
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
            await favorite.destroy();

            await article.decrement("favoritesCount");

            await article.reload();
        }

        if (!article.author) {
            return sendError(res, 500, {
                message: ArticleConstants.ARTICLE_AUTHOR_NOT_FOUND,
            });
        }

        return sendSuccess(res, 200, {
            article: {
                slug: article.slug,
                title: article.title,
                description: article.description,
                body: article.body,
                tagList: article.tagList,
                createdAt: article.createdAt,
                updatedAt: article.updatedAt,
                favorited: false,
                favoritesCount: article.favoritesCount,
                author: {
                    username: article.author.username,
                    bio: article.author.bio,
                    image: article.author.image,
                    following: false,
                },
            },
        });

    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};