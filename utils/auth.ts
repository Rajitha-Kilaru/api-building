import { Request, Response } from "express";
import { Register } from "../models";
import { authConstants } from "./constants";
import { sendError } from "./helpers";

export const getAuthenticatedUser = async (
  req: Request,
  res: Response
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Token ")) {
    sendError(res, 401, {
      errors: {
        token: [authConstants.IS_MISSING],
      },
    });

    return null;
  }

  const token = authHeader.replace("Token ", "").trim();

  const userId = Number(token);

  if (!Number.isInteger(userId)) {
    sendError(res, 401, {
      errors: {
        token: [authConstants.IS_INVALID],
      },
    });

    return null;
  }

  const user = await Register.findByPk(userId);

  if (!user) {
    sendError(res, 401, {
      errors: {
        token: [authConstants.UNAUTHORIZED],
      },
    });

    return null;
  }

  return user;
};