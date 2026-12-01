import mongoose, { Document, Model, Schema } from "mongoose";
import { MENU_CATEGORIES, MenuCategory } from "@/types";

export interface IMenuItem extends Document {
  nome: string;
  preco: number;
  categoria: MenuCategory;
  descricao?: string;
  disponivel: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MenuItemSchema = new Schema<IMenuItem>(
  {
    nome: {
      type: String,
      required: [true, "Nome do item é obrigatório"],
      trim: true,
      minlength: [2, "Nome deve ter ao menos 2 caracteres"],
      maxlength: [100, "Nome deve ter no máximo 100 caracteres"],
    },
    preco: {
      type: Number,
      required: [true, "Preço é obrigatório"],
      min: [0.01, "Preço deve ser maior que zero"],
    },
    categoria: {
      type: String,
      enum: MENU_CATEGORIES,
      required: [true, "Categoria é obrigatória"],
    },
    descricao: {
      type: String,
      trim: true,
      maxlength: [250, "Descrição deve ter no máximo 250 caracteres"],
      default: "",
    },
    disponivel: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

MenuItemSchema.index({ categoria: 1, disponivel: 1, nome: 1 });

export const MenuItem: Model<IMenuItem> =
  mongoose.models.MenuItem ||
  mongoose.model<IMenuItem>("MenuItem", MenuItemSchema);
