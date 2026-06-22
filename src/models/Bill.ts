import mongoose, { Schema, Document, Model } from "mongoose";

export interface IChargeBreakdown {
  slabCharges: { slab: string; units: number; rate: number; amount: number }[];
  energyCharge: number;
  fixedCharge: number;
  taxAmount: number;
  lateFee: number;
  totalAmount: number;
}

export interface IBill extends Document {
  _id: mongoose.Types.ObjectId;
  billNumber: string;
  userId: mongoose.Types.ObjectId;
  meterReadingId: mongoose.Types.ObjectId;
  billingPeriodStart: Date;
  billingPeriodEnd: Date;
  unitsConsumed: number;
  previousReading: number;
  currentReading: number;
  chargeBreakdown: IChargeBreakdown;
  totalAmount: number;
  dueDate: Date;
  status: "generated" | "paid" | "overdue" | "partial";
  paymentDate?: Date;
  generatedAt: Date;
  createdAt: Date;
}

const BillSchema = new Schema<IBill>(
  {
    billNumber: { type: String, unique: true, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    meterReadingId: { type: Schema.Types.ObjectId, ref: "MeterReading" },
    billingPeriodStart: { type: Date, required: true },
    billingPeriodEnd: { type: Date, required: true },
    unitsConsumed: { type: Number, required: true },
    previousReading: { type: Number, required: true },
    currentReading: { type: Number, required: true },
    chargeBreakdown: {
      slabCharges: [
        {
          slab: String,
          units: Number,
          rate: Number,
          amount: Number,
        },
      ],
      energyCharge: Number,
      fixedCharge: Number,
      taxAmount: Number,
      lateFee: Number,
      totalAmount: Number,
    },
    totalAmount: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    status: { type: String, enum: ["generated", "paid", "overdue", "partial"], default: "generated" },
    paymentDate: { type: Date },
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const Bill: Model<IBill> =
  mongoose.models.Bill || mongoose.model<IBill>("Bill", BillSchema);
export default Bill;
