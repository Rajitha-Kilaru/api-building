// import { Request, Response } from "express";
// import { Register } from "../models";

// const getUsername = (req: Request, res: Response): string | undefined => {
//     const { username } = req.params;

//     if (typeof username !== "string" || !username) {
//         res.status(422).json({
//             errors: {
//                 username: ["is missing"],
//             },
//         });
//         return undefined;
//     }

//     return username;
// };

// const findProfile = async (username: string, res: Response) => {
//     const profile = await Register.findOne({ where: { username } });

//     if (!profile) {
//         res.status(404).json({
//             errors: {
//                 profile: ["not found"],
//             },
//         });
//         return undefined;
//     }

//     return profile;
// };

// const sendProfile = (res: Response, profile: Register, following: boolean) => {
//     return res.status(200).json({
//         profile: {
//             username: profile.username,
//             bio: profile.bio,
//             image: profile.image,
//             following,
//         },
//     });
// };

// const profileHandler = (following: boolean, errorMessage: string) => {
//     return async (req: Request, res: Response) => {
//         try {
//             const username = getUsername(req, res);
//             if (!username) {
//                 return;
//             }

//             const profile = await findProfile(username, res);
//             if (!profile) {
//                 return;
//             }

//             return sendProfile(res, profile, following);
//         } catch (error) {
//             console.error(errorMessage, error);
//             return res.status(500).json({
//                 message: "Internal server error",
//             });
//         }
//     };
// };

// export const getProfile = profileHandler(false, "Error fetching profile:");
// export const createFollowUser = profileHandler(true, "Error following user:");
// export const deleteFollowUser = profileHandler(false, "Error unfollowing user:");

import { Request, Response } from "express";
import { Register, Follow } from "../models";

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

const findProfile = async (
    username: string,
    res: Response
): Promise<Register | undefined> => {
    const profile = await Register.findOne({
        where: { username },
    });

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

const sendProfile = (
    res: Response,
    profile: Register,
    following: boolean
) => {
    return res.status(200).json({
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
            return res.status(422).json({
                errors: {
                    username: ["is missing"],
                },
            });
        }

        const profile = await Register.findOne({
            where: { username },
        });

        if (!profile) {
            return res.status(404).json({
                errors: {
                    profile: ["not found"],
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

        return res.status(200).json({
            profile: {
                username: profile.username,
                bio: profile.bio,
                image: profile.image,
                following,
            },
        });
    } catch (error) {
        console.error("Error fetching profile:", error);

        return res.status(500).json({
            message: "Internal server error",
        });
    }
};


export const createFollowUser = async (
    req: Request,
    res: Response
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Token ")) {
            return res.status(401).json({
                errors: {
                    token: ["is missing"],
                },
            });
        }

        const token = authHeader.replace("Token ", "").trim();

        const followerId = Number(token);

        if (!Number.isInteger(followerId)) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const currentUser = await Register.findByPk(followerId);

        if (!currentUser) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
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
            return res.status(422).json({
                errors: {
                    profile: ["cannot follow yourself"],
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
        console.error("Error following user:", error);

        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const deleteFollowUser = async (
    req: Request,
    res: Response
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Token ")) {
            return res.status(401).json({
                errors: {
                    token: ["is missing"],
                },
            });
        }

        const token = authHeader.replace("Token ", "").trim();

        const followerId = Number(token);

        if (!Number.isInteger(followerId)) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
        }

        const currentUser = await Register.findByPk(followerId);

        if (!currentUser) {
            return res.status(401).json({
                errors: {
                    token: ["is invalid"],
                },
            });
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
        console.error("Error unfollowing user:", error);

        return res.status(500).json({
            message: "Internal server error",
        });
    }
};