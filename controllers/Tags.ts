import { Request, Response } from "express";
import { Articles } from "../models";
import { InternalServerErrorConstants } from "../utils/constants";
import { sendError, sendSuccess } from "../utils/helpers";
export const getTags = async (_req: Request, res: Response) => {
    try {
    const articles = await Articles.findAll({
        attributes: ["tagList"],
    });
    const tags = articles.flatMap((article: any) => article.tagList);
    return sendSuccess(res, 200, {
        tags: [...new Set(tags)],
    });
    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
}