import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPayment extends Document {
  _id: mongoose.Types.ObjectId;
  paymentId: string;
  billId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  amount: number;
  method: "upi" | "credit_card" | "debit_card" | "net_banking" | "wallet";
  status: "pending" | "processing" | "completed" | "failed" | "refunded";
  transactionId: string;
  paymentDate: Date;
  receiptNumber: string;
  createdAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    paymentId: { type: String, unique: true, required: true },
    billId: { type: Schema.Types.ObjectId, ref: "Bill", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true },
    method: {
      type: String,
      enum: ["upi", "credit_card", "debit_card", "net_banking", "wallet"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed", "refunded"],
      default: "pending",
    },
    transactionId: { type: String, required: true },
    paymentDate: { type: Date, default: Date.now },
    receiptNumber: { type: String, required: true },
  },
  { timestamps: true }
);

const Payment: Model<IPayment> =
  mongoose.models.Payment || mongoose.model<IPayment>("Payment", PaymentSchema);
export default Payment;
