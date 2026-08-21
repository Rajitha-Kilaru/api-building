import { Request, Response } from 'express';
import { Register } from '../models';

 const createRegisterUsers = async (req: Request, res: Response) => {
    try {
        const { username, email, password } = req.body.user;
        
        if (!username || !email || !password) {
            return res.status(422).json({ errors: { username: [ "can't be blank" ], email: [ "can't be blank" ], password: [ "can't be blank" ] } });
        }
        const existingEmail = await Register.findOne({ where: { email } });
        const existingUsername = await Register.findOne({ where: { username } });
        console.log('existingEmail==', existingEmail);
        if (existingEmail) {
            return res.status(409).json({ errors: { email: [ "has already been taken" ] } });
        }

        if (existingUsername) {
            return res.status(409).json({ errors: { username: [ "has already been taken" ] } });
        }

        // Create a new user
        const newUser = await Register.create({ username, email, password });

        return res.status(201).json({ message: 'User registered successfully', user: {
            email: newUser.email,
            username: newUser.username,
            token: newUser.username + newUser.email + newUser.password,
            bio: null,
            image: null
        } });
    } catch (error) {
        console.error('Error registering user:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export default createRegisterUsers;