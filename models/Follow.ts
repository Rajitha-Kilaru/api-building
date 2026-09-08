import {
    DataTypes,
    Model,
    InferAttributes,
    InferCreationAttributes,
    CreationOptional,
} from "sequelize";

import sequelize from "../config/database";

class Follow extends Model<
    InferAttributes<Follow>,
    InferCreationAttributes<Follow>
> {
    declare id: CreationOptional<number>;

    declare followerId: number;

    declare followingId: number;

    declare createdAt: CreationOptional<Date>;
    declare updatedAt: CreationOptional<Date>;
}

Follow.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },

        followerId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        followingId: {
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
        }
    },
    {
        sequelize,
        tableName: "follows",
        timestamps: true,

        indexes: [
            {
                unique: true,
                fields: ["followerId", "followingId"],
            },
        ],
    }
);

export default Follow;