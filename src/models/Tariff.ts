import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISlab {
  minUnits: number;
  maxUnits: number;
  ratePerUnit: number;
}

export interface ITariff extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  connectionType: "domestic" | "commercial" | "industrial";
  slabs: ISlab[];
  fixedCharge: number;
  taxPercentage: number;
  lateFeePerDay: number;
  dueDays: number;
  isActive: boolean;
  effectiveFrom: Date;
  createdAt: Date;
}

const SlabSchema = new Schema<ISlab>(
  {
    minUnits: { type: Number, required: true },
    maxUnits: { type: Number, required: true },
    ratePerUnit: { type: Number, required: true },
  },
  { _id: false }
);

const TariffSchema = new Schema<ITariff>(
  {
    name: { type: String, required: true },
    connectionType: { type: String, enum: ["domestic", "commercial", "industrial"], required: true },
    slabs: [SlabSchema],
    fixedCharge: { type: Number, default: 50 },
    taxPercentage: { type: Number, default: 18 },
    lateFeePerDay: { type: Number, default: 10 },
    dueDays: { type: Number, default: 15 },
    isActive: { type: Boolean, default: true },
    effectiveFrom: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const Tariff: Model<ITariff> =
  mongoose.models.Tariff || mongoose.model<ITariff>("Tariff", TariffSchema);
export default Tariff;
