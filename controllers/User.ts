import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { Register } from "../models";

export const getUsers = async (req: Request, res: Response) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Token ")) {
            return res.status(401).json({
                errors: {
                    token: ["is missing"],
                },
            });
        }

        const token = authHeader.replace("Token ", "");
        const userId = Number(token);

        if (!Number.isInteger(userId)) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const user = await Register.findByPk(userId);
        if (!user) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        return res.status(200).json({
            user: {
                username: user.username,
                email: user.email,
                bio: user.bio,
                image: user.image,
                token: token,
            },
        });

    } catch (error) {
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const updateUser = async (req: Request, res: Response) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({
                errors: {
                    token: ["is missing"],
                },
            });
        }

        const token = authHeader.replace("Token ", "");
        const userId = Number(token);

        if (!Number.isInteger(userId)) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const user = await Register.findByPk(userId);

        if (!user) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const {
            username,
            email,
            password,
            bio,
            image
        } = req.body.user

        if (username !== undefined && (!username || username === null)) {
            return res.status(422).json({
                errors: {
                    username: ["can't be blank"],
                },
            });
        }

        if (email !== undefined && (!email || email === null)) {
            return res.status(422).json({
                errors: {
                    email: ["can't be blank"],
                },
            });
        }

        if (password !== undefined && (!password || password === null)) {
            return res.status(422).json({
                errors: {
                    password: ["can't be blank"],
                },
            });
        }

        if (password !== undefined && password !== null && password.length < 8) {
            return res.status(422).json({
                errors: {
                    password: ["is too short (minimum is 8 characters)"],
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
            message: "User updated successfully",
            user: {
                username: user.username,
                email: user.email,
                bio: user.bio,
                image: user.image,
                token: token,
            },
        });
    } catch (error) {
        return res.status(500).json({
            message: "Internal server error",
        });
    }
}
