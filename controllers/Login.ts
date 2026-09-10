import { Request, Response } from "express";
import { Register } from "../models";
import { authConstants, cannotBeBlankConstants, InternalServerErrorConstants, userConstants } from "../utils/constants";
import { sendError, sendSuccess } from "../utils/helpers";

const createLoginUsers = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body.user;
        if (!email || !password) {
            return sendError(res, 422, { errors: { email: [cannotBeBlankConstants.CANNOT_BE_BLANK], password: [cannotBeBlankConstants.CANNOT_BE_BLANK] } });
        }

        const loginUser = await Register.findOne({ where: { email, password } });
        if (!loginUser) {
            return sendError(res, 401, { errors: { credentials: [authConstants.INVALID_CREDENTIALS] } });
        }

        return sendSuccess(res, 200, {
            message: userConstants.LOGIN_SUCCESSFUL,
            user: {
                email: loginUser.email,
                username: loginUser.username,
                token: String(loginUser.id),
                bio: null,
                image: null
            }
        });
    } catch (error) {
        return sendError(res, 500, { message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR });
    }
}
export default createLoginUsers;