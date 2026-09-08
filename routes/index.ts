import { Router } from "express";
import router from "./Register";
import loginRouter from "./Login";
import userRouter from "./User";   
import profileRouter from "./Profile"; 
import articleRouter from "./Articles";
import commentRouter from "./Comments";
import tagRouter from "./Tags";

const routes = Router();

routes.use("/api", router);
routes.use("/api", loginRouter);
routes.use("/api", userRouter);
routes.use("/api", profileRouter);
routes.use("/api", articleRouter);
routes.use("/api", commentRouter);
routes.use("/api", tagRouter);

export default routes;