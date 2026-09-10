import { Request, Response } from 'express';
import { Register } from '../models';
import { cannotBeBlankConstants, InternalServerErrorConstants, userConstants, } from '../utils/constants';

 const createRegisterUsers = async (req: Request, res: Response) => {
    try {
        const { username, email, password } = req.body.user;
        
        if (!username || !email || !password) {
            return res.status(422).json({ errors: { username: [ cannotBeBlankConstants.CANNOT_BE_BLANK ], email: [ cannotBeBlankConstants.CANNOT_BE_BLANK ], password: [ cannotBeBlankConstants.CANNOT_BE_BLANK ] } });
        }
        const existingEmail = await Register.findOne({ where: { email } });
        const existingUsername = await Register.findOne({ where: { username } });

        if (existingEmail || existingUsername) { 
            return res.status(409).json({ errors: { email: [ userConstants.HAS_ALREADY_BEEN_TAKEN ], username: [ userConstants.HAS_ALREADY_BEEN_TAKEN ] } });
        }

        const newUser = await Register.create({ username, email, password });

        return res.status(201).json({ message: userConstants.USER_REGISTERED_SUCCESSFULLY, user: {
            email: newUser.email,
            username: newUser.username,
            token: String(newUser.id),
            bio: null,
            image: null
        } });
    } catch (error) {
        return res.status(500).json({ message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR });
    }
};

export default createRegisterUsers;