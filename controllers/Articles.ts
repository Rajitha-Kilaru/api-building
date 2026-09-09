import { Request, Response } from "express";
import { Articles, Register, Follow, ArticleFavorite } from "../models";
import { Op } from "sequelize";
import { z } from "zod";
import { articleSlugSchema } from "../validators/article.validator";

const generateSlug = (title: string): string => {
    return title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-");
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
                throw new Error("Article author not found");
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

        return res.status(200).json({
            articles: responseArticles,
            articlesCount: count,
        });

    } catch (error) {
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const createArticles = async (req: Request, res: Response) => {
    try {
        const authHeader = req.headers.authorization;

        if (
            !authHeader || !authHeader.startsWith("Token ")
        ) {
            return res.status(401).json({
                errors: {
                    token: ["is missing"],
                },
            });
        }

        const token = authHeader.replace("Token ", "").trim();

        const author = await Register.findByPk(token);

        if (!author) {
            return res.status(401).json({ errors: "not found" })
        }

        const { title, description, body, tagList = [] } = req.body.article;
        if (!title || !description || !body || !tagList) {
            return res.status(422).json({ errors: { title: ["can't be blank"], description: ["can't be blank"], body: ["can't be blank"], tagList: ["can't be blank"] } })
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

        return res.status(201).json({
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
        return res.status(500).json({ message: "Error creating Articles" })
    }
}

export const getArticleFeed = async (
    req: Request,
    res: Response
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Token ")) {
            return res.status(401).json({
                errors: {
                    token: ["is missing"],
                },
            });
        }

        const token = authHeader.replace("Token ", "").trim();
        const currentUserId = Number(token);

        if (!Number.isInteger(currentUserId)) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const currentUser = await Register.findByPk(currentUserId);

        if (!currentUser) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const limit = Number(req.query.limit ?? 20);
        const offset = Number(req.query.offset ?? 0);

        const follows = await Follow.findAll({
            where: {
                followerId: currentUserId,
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
                throw new Error("Article author not found");
            }

            return {
                slug: article.slug,
                title: article.title,
                description: article.description,
                // body: article.body,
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

        return res.status(200).json({
            articles: responseArticles,
            articlesCount: count,
        });

    } catch (error) {
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const getArticleById = async (req: Request, res: Response) => {
    try {
        const { slug } = req.params;

        if (!slug) {
            return res.status(422).json({
                errors: {
                    slug: ["is missing"],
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
            return res.status(404).json({
                errors: {
                    article: ["not found"],
                },
            });
        }

        if (!article.author) {
            return res.status(500).json({
                message: "Article author not found",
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

        return res.status(200).json({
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
        return res.status(500).json({
            message: "Internal server error",
        });
    }
}

export const updateArticle = async (
    req: Request,
    res: Response
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Token ")) {
            return res.status(401).json({
                errors: {
                    token: ["is missing"],
                },
            });
        }

        const token = authHeader.replace("Token ", "").trim();

        const user = await Register.findByPk(Number(token));

        if (!user) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const { slug } = req.params;

        const article = await Articles.findOne({
            where: { slug },
        });

        if (!article) {
            return res.status(404).json({
                errors: {
                    article: ["not found"],
                },
            });
        }

        if (article.authorId !== user.id) {
            return res.status(403).json({
                errors: {
                    article: ["forbidden"],
                },
            });
        }

        const articleData = req.body?.article;

        if (!articleData || typeof articleData !== "object") {
            return res.status(422).json({
                errors: {
                    article: ["is required"],
                },
            });
        }

        const {
            title,
            description,
            body,
            tagList,
        } = articleData;

        if (title === "" || title === null) {
            return res.status(422).json({
                errors: {
                    title: ["can't be blank"],
                },
            });
        }

        if (description === "" || description === null) {
            return res.status(422).json({
                errors: {
                    description: ["can't be blank"],
                },
            });
        }

        if (body === "" || body === null) {
            return res.status(422).json({
                errors: {
                    body: ["can't be blank"],
                },
            });
        }

        if (tagList !== undefined && !Array.isArray(tagList)) {
            return res.status(422).json({
                errors: {
                    tagList: ["must be an array"],
                },
            });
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

        return res.status(200).json({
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
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const deleteArticle = async (
    req: Request,
    res: Response
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Token ")) {
            return res.status(401).json({
                errors: {
                    token: ["is missing"],
                },
            });
        }

        const token = authHeader
            .replace("Token ", "")
            .trim();

        const userId = Number(token);

        if (!Number.isInteger(userId)) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const user = await Register.findByPk(userId);

        if (!user) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const { slug } = req.params;

        const article = await Articles.findOne({
            where: {
                slug,
            },
        });

        if (!article) {
            return res.status(404).json({
                errors: {
                    article: ["not found"],
                },
            });
        }

        if (article.authorId !== user.id) {
            return res.status(403).json({
                errors: {
                    article: ["forbidden"],
                },
            });
        }

        await article.destroy();

        return res.status(204).send();

    } catch (error) {
        return res.status(500).json({
            message: "Internal server error",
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
            return res.status(422).json({
                errors: {
                    slug: z.treeifyError(validation.error).properties?.slug?.errors ?? [],
                },
            });
        }

        const { slug } = validation.data;
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Token ")) {
            return res.status(401).json({
                errors: {
                    token: ["is missing"],
                },
            });
        }

        const token = authHeader
            .replace("Token ", "")
            .trim();

        const userId = Number(token);

        if (!Number.isInteger(userId)) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const user = await Register.findByPk(userId);

        if (!user) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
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
                    attributes: [
                        "username",
                        "bio",
                        "image",
                    ],
                },
            ],
        });

        if (!article) {
            return res.status(404).json({
                errors: {
                    article: ["not found"],
                },
            });
        }

        const [favorite, created] =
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
        // await article.increment("favoritesCount");

        await article.reload();

        if (!article.author) {
            return res.status(500).json({
                message: "Article author not found",
            });
        }

        return res.status(200).json({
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
        return res.status(500).json({
            message: "Internal server error",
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
            return res.status(422).json({
                errors: {
                    slug: z.treeifyError(validation.error).properties?.slug?.errors ?? [],
                },
            });
        }

        const { slug } = validation.data;
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Token ")) {
            return res.status(401).json({
                errors: {
                    token: ["is missing"],
                },
            });
        }

        const token = authHeader
            .replace("Token ", "")
            .trim();

        const userId = Number(token);

        if (!Number.isInteger(userId)) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const user = await Register.findByPk(userId);

        if (!user) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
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
                    attributes: [
                        "username",
                        "bio",
                        "image",
                    ],
                },
            ],
        });

        if (!article) {
            return res.status(404).json({
                errors: {
                    article: ["not found"],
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
            return res.status(500).json({
                message: "Article author not found",
            });
        }

        return res.status(200).json({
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
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};