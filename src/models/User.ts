import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  consumerId: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: "admin" | "consumer" | "operator";
  address: string;
  city: string;
  state: string;
  pincode: string;
  meterNumber: string;
  connectionType: "domestic" | "commercial" | "industrial";
  sanctionedLoad: number;
  avatar?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    consumerId: { type: String, unique: true, required: true },
    name: { type: String, required: true },
    email: { type: String, unique: true, required: true },
    phone: { type: String, required: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["admin", "consumer", "operator"], default: "consumer" },
    address: { type: String, default: "" },
    city: { type: String, default: "" },
    state: { type: String, default: "" },
    pincode: { type: String, default: "" },
    meterNumber: { type: String, default: "" },
    connectionType: { type: String, enum: ["domestic", "commercial", "industrial"], default: "domestic" },
    sanctionedLoad: { type: Number, default: 3 },
    avatar: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
export default User;
