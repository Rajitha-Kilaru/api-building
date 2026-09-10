import { Request, Response } from 'express';
import { Register } from '../models';
import { cannotBeBlankConstants, InternalServerErrorConstants, userConstants, } from '../utils/constants';
import { sendError, sendSuccess } from '../utils/helpers';

 const createRegisterUsers = async (req: Request, res: Response) => {
    try {
        const { username, email, password } = req.body.user;
        
        if (!username || !email || !password) {
            return sendError(res, 422, { errors: { username: [ cannotBeBlankConstants.CANNOT_BE_BLANK ], email: [ cannotBeBlankConstants.CANNOT_BE_BLANK ], password: [ cannotBeBlankConstants.CANNOT_BE_BLANK ] } });
        }
        const existingEmail = await Register.findOne({ where: { email } });
        const existingUsername = await Register.findOne({ where: { username } });

        if (existingEmail || existingUsername) { 
            return sendError(res, 409, { errors: { email: [ userConstants.HAS_ALREADY_BEEN_TAKEN ], username: [ userConstants.HAS_ALREADY_BEEN_TAKEN ] } });
        }

        const newUser = await Register.create({ username, email, password });

        return sendSuccess(res, 201, { message: userConstants.USER_REGISTERED_SUCCESSFULLY, user: {
            email: newUser.email,
            username: newUser.username,
            token: String(newUser.id),
            bio: null,
            image: null
        } });
    } catch (error) {
        return sendError(res, 500, { message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR });
    }
};

export default createRegisterUsers;