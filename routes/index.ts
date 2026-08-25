import { Router } from "express";
import router from "./Register";
import loginRouter from "./Login";
import userRouter from "./User";   
import profileRouter from "./Profile"; 

const routes = Router();

routes.use("/api", router);
routes.use("/api", loginRouter);
routes.use("/api", userRouter);
routes.use("/api", profileRouter);

export default routes;