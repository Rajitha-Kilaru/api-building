import { Request, Response } from "express";
import { Articles } from "../models";
import { InternalServerErrorConstants } from "../utils/constants";
export const getTags = async (_req: Request, res: Response) => {
    try {
    const articles = await Articles.findAll({
        attributes: ["tagList"],
    });
    const tags = articles.flatMap((article: any) => article.tagList);
    return res.status(200).json({
        tags: [...new Set(tags)],
    });
    } catch (error) {
        return res.status(500).json({
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
}