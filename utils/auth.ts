import { Request, Response } from "express";
import { Register } from "../models";
import { authConstants } from "./constants";

export const getAuthenticatedUser = async (
  req: Request,
  res: Response
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Token ")) {
    res.status(401).json({
      errors: {
        token: [authConstants.IS_MISSING],
      },
    });

    return null;
  }

  const token = authHeader.replace("Token ", "").trim();

  const userId = Number(token);

  if (!Number.isInteger(userId)) {
    res.status(401).json({
      errors: {
        token: [authConstants.IS_INVALID],
      },
    });

    return null;
  }

  const user = await Register.findByPk(userId);

  if (!user) {
    res.status(401).json({
      errors: {
        token: [authConstants.UNAUTHORIZED],
      },
    });

    return null;
  }

  return user;
};