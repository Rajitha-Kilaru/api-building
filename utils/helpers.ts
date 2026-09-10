import { Response } from "express";

type ResponseBody = Record<string, unknown>;

export const generateSlug = (title: string): string => {
    return title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-");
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