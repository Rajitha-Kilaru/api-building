import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { Register } from "../models";

export const getUsers = async (req: Request, res: Response) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Token ")) {
            // console.log("Authorization header is missing == ", authHeader);
            return res.status(401).json({
                errors: {
                    token: ["is missing"],
                },
            });
        }

        const token = authHeader.replace("Token ", "");

        // console.log("Token == ", token);

        const userId = Number(token);

        if (!Number.isInteger(userId)) {
            // console.log("Invalid token format == ", userId);
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        // console.log("User ID from token == ", userId);

        const user = await Register.findByPk(userId);

        // console.log("User found == ", user);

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
        console.error("Error fetching user:", error);

        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const updateUser = async (req: Request, res: Response) => {
    try {
        const authHeader = req.headers.authorization;

        // console.log("Header == ", authHeader);

        if (!authHeader) {
            return res.status(401).json({
                errors: {
                    token: ["is missing"],
                },
            });
        }

        const token = authHeader.replace("Token ", "");

        // console.log("Token == ", token);

        const userId = Number(token);

        if (!Number.isInteger(userId)) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const user = await Register.findByPk(userId);

        // console.log(
        //     "User == ",
        //     user?.username,
        //     user?.email
        // );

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

        // console.log("Request Body == ", username, email, password, bio, image, req.body, user);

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

        // console.log("BIO FROM REQUEST:", bio);
        // console.log("BIO BEFORE SAVE:", user.bio);

        await user.save();

        // console.log("BIO AFTER SAVE:", user.bio);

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
        console.error("Error updating user:", error);

        return res.status(500).json({
            message: "Internal server error",
        });
    }
}
