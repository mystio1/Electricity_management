import mongoose, { Schema, Document, Model } from "mongoose";

export interface IMeterReading extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  meterNumber: string;
  previousReading: number;
  currentReading: number;
  unitsConsumed: number;
  readingDate: Date;
  readingType: "manual" | "smart" | "estimated";
  imageUrl?: string;
  status: "pending" | "verified" | "disputed";
  notes?: string;
  createdAt: Date;
}

const MeterReadingSchema = new Schema<IMeterReading>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    meterNumber: { type: String, required: true },
    previousReading: { type: Number, required: true },
    currentReading: { type: Number, required: true },
    unitsConsumed: { type: Number, required: true },
    readingDate: { type: Date, required: true },
    readingType: { type: String, enum: ["manual", "smart", "estimated"], default: "manual" },
    imageUrl: { type: String },
    status: { type: String, enum: ["pending", "verified", "disputed"], default: "pending" },
    notes: { type: String },
  },
  { timestamps: true }
);

MeterReadingSchema.pre("save", function () {
  this.unitsConsumed = this.currentReading - this.previousReading;
});

const MeterReading: Model<IMeterReading> =
  mongoose.models.MeterReading || mongoose.model<IMeterReading>("MeterReading", MeterReadingSchema);
export default MeterReading;
