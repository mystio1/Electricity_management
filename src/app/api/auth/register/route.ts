import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import Notification from "@/models/Notification";
import { signToken } from "@/lib/auth";
import { generateId } from "@/utils/helpers";

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();
    const { name, email, phone, password, address, city, state, pincode, connectionType } = body;

    if (!name || !email || !phone || !password) {
      return NextResponse.json({ error: "Name, email, phone and password are required" }, { status: 400 });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const consumerId = generateId("CON");
    const meterNumber = generateId("MTR");

    const user = await User.create({
      consumerId,
      name,
      email,
      phone,
      password: hashedPassword,
      address: address || "",
      city: city || "",
      state: state || "",
      pincode: pincode || "",
      meterNumber,
      connectionType: connectionType || "domestic",
      role: "consumer",
    });

    await Notification.create({
      userId: user._id,
      title: "Welcome to VoltBill!",
      message: `Your consumer ID is ${consumerId}. Your meter number is ${meterNumber}.`,
      type: "system",
    });

    const token = await signToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    return NextResponse.json({
      token,
      user: {
        _id: user._id,
        consumerId: user.consumerId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        meterNumber: user.meterNumber,
        connectionType: user.connectionType,
        address: user.address,
        city: user.city,
        state: user.state,
        pincode: user.pincode,
        sanctionedLoad: user.sanctionedLoad,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
