import {
    DataTypes,
    Model,
    InferAttributes,
    InferCreationAttributes,
    CreationOptional,
} from "sequelize";

import sequelize from "../config/database";

class ArticleFavorite extends Model<
    InferAttributes<ArticleFavorite>,
    InferCreationAttributes<ArticleFavorite>
> {
    declare id: CreationOptional<number>;
    declare articleId: number;
    declare userId: number;
    declare createdAt: CreationOptional<Date>;
    declare updatedAt: CreationOptional<Date>;
}

ArticleFavorite.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },

        articleId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
        },

        updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
        },
    },
    {
        sequelize,
        tableName: "article_favorites",
        timestamps: true,
        indexes: [
            {
                unique: true,
                fields: ["articleId", "userId"],
            },
        ],
    }
);

export default ArticleFavorite;