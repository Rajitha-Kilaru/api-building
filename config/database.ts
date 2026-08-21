import { Sequelize } from 'sequelize';
import { env } from './env';

const sequelize = new Sequelize({
    dialect: env.dialect,
    host: env.dbHost,
    port: env.dbPort,
    database: env.dbName,
    username: env.dbUser,
    password: env.dbPassword,
    logging: env.dbLogging === 'true' ? console.log : false,
    pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
    }
})

export default sequelize;