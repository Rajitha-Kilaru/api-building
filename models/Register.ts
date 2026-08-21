import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import sequelize from '../config/database';

class Register extends Model<InferAttributes<Register>, InferCreationAttributes<Register>> {
    declare id: CreationOptional<number>;
    declare username: string;
    declare email: string;
    declare password: string;
}

Register.init({
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    username: {
        type: DataTypes.STRING,
        allowNull: false
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    }
}, {
    sequelize,
    modelName: 'Register',
    tableName: 'registers',
    timestamps: true
});

export default Register;