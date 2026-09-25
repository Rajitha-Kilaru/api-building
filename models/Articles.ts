import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import sequelize from "../config/database";
import Register from './Register';

class Articles extends Model<
    InferAttributes<Articles>,
    InferCreationAttributes<Articles>
> {
    declare id: CreationOptional<number>;
    declare slug: string;
    declare title: string;
    declare description: string;
    declare body: string;
    declare tagList: string[];
    declare authorId: number;
    declare favoritesCount: CreationOptional<number>;
    declare createdAt:  CreationOptional<Date>;
    declare updatedAt: CreationOptional<Date>;
    declare author?: Register;
}

Articles.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },

        slug: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
        },

        title: {
            type: DataTypes.STRING,
            allowNull: false,
        },

        description: {
            type: DataTypes.TEXT,
            allowNull: false,
        },

        body: {
            type: DataTypes.TEXT,
            allowNull: false,
        },

        tagList: {
            type: DataTypes.JSONB,
            allowNull: false,
            defaultValue: [],
        },

        authorId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        favoritesCount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        createdAt: {
            type: DataTypes.DATE,
            allowNull: false
        },
        updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
        }
    },
    {
        sequelize,
        tableName: "articles",
        timestamps: true,
    }
);

export default Articles;