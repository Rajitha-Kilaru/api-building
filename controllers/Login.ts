import { Request, Response } from "express";
import { Register } from "../models";
import { authConstants, cannotBeBlankConstants, InternalServerErrorConstants, userConstants } from "../utils/constants";

const createLoginUsers = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body.user;
        if (!email || !password) {
            return res.status(422).json({ errors: { email: [cannotBeBlankConstants.CANNOT_BE_BLANK], password: [cannotBeBlankConstants.CANNOT_BE_BLANK] } });
        }

        const loginUser = await Register.findOne({ where: { email, password } });
        if (!loginUser) {
            return res.status(401).json({ errors: { credentials: [authConstants.INVALID_CREDENTIALS] } });
        }

        return res.status(200).json({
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
        res.status(500).json({ message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR });
    }
}
export default createLoginUsers;