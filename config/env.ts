import dotenv from 'dotenv';
import { Dialect } from 'sequelize';

dotenv.config();

export const env = {
  port: process.env.PORT,
  dialect: process.env.DIALECT as Dialect,
  dbHost: process.env.DB_HOST,
  dbPort: parseInt(process.env.DB_PORT || '5432'),
  dbName: process.env.DB_NAME,
  dbUser: process.env.DB_USER,
  dbPassword: process.env.DB_PASSWORD,
  dbLogging: process.env.DB_LOGGING
};
