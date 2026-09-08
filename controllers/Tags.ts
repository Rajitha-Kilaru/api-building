import { Request, Response } from "express";
import { Articles } from "../models";
export const getTags = async (req: Request, res: Response) => {
    try {
    const articles = await Articles.findAll({
        attributes: ["tagList"],
    });
    const tags = articles.flatMap((article: any) => article.tagList);
    return res.status(200).json({
        tags: [...new Set(tags)],
    });
    } catch (error) {
        console.error("Error fetching tags:", error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
}