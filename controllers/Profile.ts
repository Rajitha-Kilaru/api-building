import { Request, Response } from "express";
import { Register, Follow } from "../models";
import { authConstants, InternalServerErrorConstants, userConstants } from "../utils/constants";
import { getAuthenticatedUser } from "../utils/auth";
import { sendError, sendSuccess } from "../utils/helpers";

const getUsername = (req: Request, res: Response): string | undefined => {
    const { username } = req.params;

    if (typeof username !== "string" || !username) {
        sendError(res, 422, {
            errors: {
                username: [authConstants.IS_MISSING],
            },
        });

        return undefined;
    }

    return username;
};

const findProfile = async (
    username: string,
    res: Response
): Promise<Register | undefined> => {
    const profile = await Register.findOne({
        where: { username },
    });

    if (!profile) {
        sendError(res, 404, {
            errors: {
                profile: [authConstants.NOT_FOUND],
            },
        });

        return undefined;
    }

    return profile;
};

const sendProfile = (
    res: Response,
    profile: Register,
    following: boolean
) => {
    return sendSuccess(res, 200, {
        profile: {
            username: profile.username,
            bio: profile.bio,
            image: profile.image,
            following,
        },
    });
};


export const getProfile = async (
    req: Request,
    res: Response
) => {
    try {
        const { username } = req.params;

        if (typeof username !== "string" || !username) {
            return sendError(res, 422, {
                errors: {
                    username: [authConstants.IS_MISSING],
                },
            });
        }

        const profile = await Register.findOne({
            where: { username },
        });

        if (!profile) {
            return sendError(res, 404, {
                errors: {
                    profile: [authConstants.NOT_FOUND],
                },
            });
        }

        let following = false;

        const authHeader = req.headers.authorization;

        if (authHeader?.startsWith("Token ")) {
            const token = authHeader.replace("Token ", "").trim();

            const currentUserId = Number(token);

            if (Number.isInteger(currentUserId)) {
                const follow = await Follow.findOne({
                    where: {
                        followerId: currentUserId,
                        followingId: profile.id,
                    },
                });

                following = Boolean(follow);
            }
        }

        return sendSuccess(res, 200, {
            profile: {
                username: profile.username,
                bio: profile.bio,
                image: profile.image,
                following,
            },
        });
    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};


export const createFollowUser = async (
    req: Request,
    res: Response
) => {
    try {
        const currentUser = await getAuthenticatedUser(req, res);

        if (!currentUser) {
            return;
        }

        const username = getUsername(req, res);

        if (!username) {
            return;
        }

        const profile = await findProfile(username, res);

        if (!profile) {
            return;
        }

        if (currentUser.id === profile.id) {
            return sendError(res, 422, {
                errors: {
                    profile: [userConstants.CANNOT_FOLLOW_YOURSELF],
                },
            });
        }

        await Follow.findOrCreate({
            where: {
                followerId: currentUser.id,
                followingId: profile.id,
            },
            defaults: {
                followerId: currentUser.id,
                followingId: profile.id,
            },
        });

        return sendProfile(res, profile, true);

    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};

export const deleteFollowUser = async (
    req: Request,
    res: Response
) => {
    try {
        const currentUser = await getAuthenticatedUser(req, res);

        if (!currentUser) {
            return;
        }

        const username = getUsername(req, res);

        if (!username) {
            return;
        }

        const profile = await findProfile(username, res);

        if (!profile) {
            return;
        }

        await Follow.destroy({
            where: {
                followerId: currentUser.id,
                followingId: profile.id,
            },
        });

        return sendProfile(res, profile, false);

    } catch (error) {
        return sendError(res, 500, {
            message: InternalServerErrorConstants.INTERNAL_SERVER_ERROR,
        });
    }
};