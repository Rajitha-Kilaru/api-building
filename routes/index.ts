import { Router } from "express";
import router from "./Register";

const routes = Router();

routes.use("/api", router);

export default routes;