import mongoose, { Document, Model, Schema } from "mongoose";
import { USER_ROLES, UserRole } from "@/types";

export interface IUser extends Document {
  nome: string;
  email: string;
  senhaHash: string;
  role: UserRole;
  ativo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    nome: {
      type: String,
      required: [true, "Nome é obrigatório"],
      trim: true,
      minlength: [2, "Nome deve ter ao menos 2 caracteres"],
      maxlength: [80, "Nome deve ter no máximo 80 caracteres"],
    },
    email: {
      type: String,
      required: [true, "E-mail é obrigatório"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    senhaHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      required: true,
      default: "garcom",
    },
    ativo: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
