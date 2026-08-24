import { Router } from "express";
import router from "./Register";
import loginRouter from "./Login";
import userRouter from "./User";    

const routes = Router();

routes.use("/api", router);
routes.use("/api", loginRouter);
routes.use("/api", userRouter);

export default routes;