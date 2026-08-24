import { Request, Response } from "express";
import { Register } from "../models";

const createLoginUsers = async (req: Request, res: Response) => {
    try {
        // console.log("req.body==", req.body);
        const { email, password } = req.body.user;
        if (!email || !password) {
            return res.status(422).json({ errors: { email: ["can't be blank"], password: ["can't be blank"] } });
        }

        const loginUser = await Register.findOne({ where: { email, password } });
        // console.log("loginUser==", loginUser);
        if (!loginUser) {
            return res.status(401).json({ errors: { credentials: ["invalid"] } });
        }

        return res.status(200).json({
            message: "Login successful",
            user: {
                email: loginUser.email,
                username: loginUser.username,
                token: String(loginUser.id),
                bio: null,
                image: null
            }
        });
    } catch (error) {
        console.log("error==", error);
        res.status(500).json({ message: "Error creating login user" });
    }
}
export default createLoginUsers;