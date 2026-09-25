import { Request, Response } from "express";
import { Register } from "../models";
import { authConstants, cannotBeBlankConstants, InternalServerErrorConstants, userConstants } from "../utils/constants";
import { sendError, sendSuccess, serializeUser } from "../utils/helpers";

const createLoginUsers = async (req: Request, res: Response) => {
    try {
        const userData = req.body?.user;
        const { email, password } = userData ?? {};

        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password.trim()
        ) {
            return sendError(res, 422, { errors: { email: [cannotBeBlankConstants.CANNOT_BE_BLANK], password: [cannotBeBlankConstants.CANNOT_BE_BLANK] } });
        }

        const loginUser = await Register.findOne({ where: { email, password } });
        if (!loginUser) {
            return sendError(res, 401, { errors: { credentials: [authConstants.INVALID_CREDENTIALS] } });
        }

        return sendSuccess(res, 200, {
            message: userConstants.LOGIN_SUCCESSFUL,
            user: serializeUser(loginUser, false),
        });
    } catch (error) {
        return sendError(res, 500, { message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR });
    }
}
export default createLoginUsers;