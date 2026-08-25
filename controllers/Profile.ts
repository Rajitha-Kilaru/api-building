import { Request, Response } from "express";
import { Register } from "../models";

const getUsername = (req: Request, res: Response): string | undefined => {
    const { username } = req.params;

    if (typeof username !== "string" || !username) {
        res.status(422).json({
            errors: {
                username: ["is missing"],
            },
        });
        return undefined;
    }

    return username;
};

const findProfile = async (username: string, res: Response) => {
    const profile = await Register.findOne({ where: { username } });

    if (!profile) {
        res.status(404).json({
            errors: {
                profile: ["not found"],
            },
        });
        return undefined;
    }

    return profile;
};

const sendProfile = (res: Response, profile: Register, following: boolean) => {
    return res.status(200).json({
        profile: {
            username: profile.username,
            bio: profile.bio,
            image: profile.image,
            following,
        },
    });
};

const profileHandler = (following: boolean, errorMessage: string) => {
    return async (req: Request, res: Response) => {
        try {
            const username = getUsername(req, res);
            if (!username) {
                return;
            }

            const profile = await findProfile(username, res);
            if (!profile) {
                return;
            }

            return sendProfile(res, profile, following);
        } catch (error) {
            console.error(errorMessage, error);
            return res.status(500).json({
                message: "Internal server error",
            });
        }
    };
};

export const getProfile = profileHandler(false, "Error fetching profile:");
export const createFollowUser = profileHandler(true, "Error following user:");
export const deleteFollowUser = profileHandler(false, "Error unfollowing user:");