import { Request, Response } from "express";
import { Register } from "../models";

export const getAuthenticatedUser = async (
  req: Request,
  res: Response
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Token ")) {
    res.status(401).json({
      errors: {
        token: ["is missing"],
      },
    });

    return null;
  }

  const token = authHeader.replace("Token ", "").trim();

  const userId = Number(token);

  if (!Number.isInteger(userId)) {
    res.status(401).json({
      errors: {
        token: ["is invalid"],
      },
    });

    return null;
  }

  const user = await Register.findByPk(userId);

  if (!user) {
    res.status(401).json({
      errors: {
        body: ["Unauthorized"],
      },
    });

    return null;
  }

  return user;
};