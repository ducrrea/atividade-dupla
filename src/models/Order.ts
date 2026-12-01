import mongoose, { Document, Model, Schema, Types } from "mongoose";
import { ORDER_STATUSES, OrderStatus } from "@/types";

export interface IOrderItem {
  menuItemId: Types.ObjectId;
  nome: string;
  precoUnitario: number;
  quantidade: number;
  observacao?: string;
}

export interface IOrder extends Document {
  numeroPedido: number;
  mesa: number;
  garcomId: Types.ObjectId;
  garcomNome: string;
  itens: IOrderItem[];
  observacaoGeral?: string;
  status: OrderStatus;
  subtotal: number;
  taxaServico: number;
  valorTotal: number;
  contaFechada: boolean;
  fechadaEm?: Date | null;
  recebidoEm: Date;
  preparoEm?: Date | null;
  entregueEm?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
  {
    menuItemId: {
      type: Schema.Types.ObjectId,
      ref: "MenuItem",
      required: true,
    },
    nome: {
      type: String,
      required: true,
      trim: true,
    },
    precoUnitario: {
      type: Number,
      required: true,
      min: 0,
    },
    quantidade: {
      type: Number,
      required: true,
      min: 1,
    },
    observacao: {
      type: String,
      trim: true,
      maxlength: 160,
      default: "",
    },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    numeroPedido: {
      type: Number,
      required: true,
      unique: true,
    },
    mesa: {
      type: Number,
      required: [true, "Número da mesa é obrigatório"],
      min: [1, "Mesa deve ser maior que 0"],
      max: [99, "Mesa deve ser menor que 100"],
    },
    garcomId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    garcomNome: {
      type: String,
      required: true,
      trim: true,
    },
    itens: {
      type: [OrderItemSchema],
      validate: {
        validator: (val: IOrderItem[]) => Array.isArray(val) && val.length > 0,
        message: "O pedido deve conter ao menos 1 item",
      },
    },
    observacaoGeral: {
      type: String,
      trim: true,
      maxlength: 250,
      default: "",
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "Recebido",
      required: true,
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    taxaServico: {
      type: Number,
      default: 0,
      min: 0,
    },
    valorTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    contaFechada: {
      type: Boolean,
      default: false,
    },
    fechadaEm: {
      type: Date,
      default: null,
    },
    recebidoEm: {
      type: Date,
      default: () => new Date(),
    },
    preparoEm: {
      type: Date,
      default: null,
    },
    entregueEm: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

OrderSchema.index({ status: 1, recebidoEm: 1 });
OrderSchema.index({ mesa: 1, contaFechada: 1 });

export const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);

export async function getNextOrderNumber(): Promise<number> {
  const lastOrder = await Order.findOne()
    .sort({ numeroPedido: -1 })
    .select("numeroPedido")
    .lean();
  return lastOrder ? lastOrder.numeroPedido + 1 : 101;
}
