import mongoose, { Schema, Document, Model } from "mongoose";

export interface IComplaint extends Document {
  _id: mongoose.Types.ObjectId;
  ticketId: string;
  userId: mongoose.Types.ObjectId;
  category: "incorrect_billing" | "power_outage" | "meter_issue" | "voltage_fluctuation" | "new_connection" | "other";
  subject: string;
  description: string;
  priority: "low" | "medium" | "high" | "critical";
  status: "open" | "in_progress" | "resolved" | "closed";
  adminResponse?: string;
  resolvedAt?: Date;
  attachments?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const ComplaintSchema = new Schema<IComplaint>(
  {
    ticketId: { type: String, unique: true, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    category: {
      type: String,
      enum: ["incorrect_billing", "power_outage", "meter_issue", "voltage_fluctuation", "new_connection", "other"],
      required: true,
    },
    subject: { type: String, required: true },
    description: { type: String, required: true },
    priority: { type: String, enum: ["low", "medium", "high", "critical"], default: "medium" },
    status: { type: String, enum: ["open", "in_progress", "resolved", "closed"], default: "open" },
    adminResponse: { type: String },
    resolvedAt: { type: Date },
    attachments: [String],
  },
  { timestamps: true }
);

const Complaint: Model<IComplaint> =
  mongoose.models.Complaint || mongoose.model<IComplaint>("Complaint", ComplaintSchema);
export default Complaint;
