import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { getAuthenticatedUser } from "../utils/auth";
import { cannotBeBlankConstants, InternalServerErrorConstants, userConstants } from "../utils/constants";

export const getUsers = async (req: Request, res: Response) => {
    try {
        const user = await getAuthenticatedUser(req, res);
        if (!user) {
            return;
        }

        return res.status(200).json({
            user: {
                username: user.username,
                email: user.email,
                bio: user.bio,
                image: user.image,
                token: String(user.id),
            },
        });

    } catch (error) {
        return res.status(500).json({
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};

export const updateUser = async (req: Request, res: Response) => {
    try {
        const user = await getAuthenticatedUser(req, res);
        if (!user) {
            return;
        }

        const {
            username,
            email,
            password,
            bio,
            image
        } = req.body.user;

        if (username !== undefined && (!username || username === null)) {
            return res.status(422).json({
                errors: {
                    username: [cannotBeBlankConstants.CANNOT_BE_BLANK],
                },
            });
        }

        if (email !== undefined && (!email || email === null)) {
            return res.status(422).json({
                errors: {
                    email: [cannotBeBlankConstants.CANNOT_BE_BLANK],
                },
            });
        }

        if (password !== undefined && (!password || password === null)) {
            return res.status(422).json({
                errors: {
                    password: [cannotBeBlankConstants.CANNOT_BE_BLANK],
                },
            });
        }

        if (password !== undefined && password !== null && password.length < 8) {
            return res.status(422).json({
                errors: {
                    password: [cannotBeBlankConstants.PASSWORD_TOO_SHORT],
                },
            });
        }

        if (username !== undefined) {
            user.username = username;
        }
        if (email !== undefined) {
            user.email = email;
        }
        if (password !== undefined) {
            user.password = await bcrypt.hash(
                password,
                10
            );
        }

        if (bio !== undefined) {
            user.bio = bio === "" ? null : bio;
        }

        if (image !== undefined) {
            user.image = image === "" ? null : image;
        }

        await user.save();

        return res.status(200).json({
            message: userConstants.USER_UPDATED_SUCCESSFULLY,
            user: {
                username: user.username,
                email: user.email,
                bio: user.bio,
                image: user.image,
                token: String(user.id),
            },
        });
    } catch (error) {
        return res.status(500).json({
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
}
