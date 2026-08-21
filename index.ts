import express from "express";
import routes from "./routes";
import { env } from "./config/env";
import sequelize from "./config/database";

const app = express();

app.use(express.json());
app.use("/", routes);


sequelize.authenticate()
  .then(async () => {
    console.log("Database connection has been established successfully.");
    await sequelize.sync({ alter: true });

    app.listen(env.port, () => {
      console.log(`Server is running on port ${env.port}`);
    });
  })
  .catch((err) => {
    console.error("Unable to connect to the database:", err);
  });
