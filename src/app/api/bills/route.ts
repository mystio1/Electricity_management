import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Bill from "@/models/Bill";
import MeterReading from "@/models/MeterReading";
import Tariff from "@/models/Tariff";
import User from "@/models/User";
import Notification from "@/models/Notification";
import { getAuthUser } from "@/lib/auth";
import { generateId, calculateSlabCharges } from "@/utils/helpers";

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "12");
    const status = searchParams.get("status");

    const query: Record<string, unknown> = authUser.role === "admin" ? {} : { userId: authUser.userId };
    if (status) query.status = status;

    const total = await Bill.countDocuments(query);
    const bills = await Bill.find(query)
      .populate("userId", "name consumerId meterNumber email address city")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return NextResponse.json({ bills, total, page, pages: Math.ceil(total / limit) });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const body = await req.json();
    const { meterReadingId, userId: targetUserId } = body;

    const userId = targetUserId || authUser.userId;
    const user = await User.findById(userId);
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    let reading;
    if (meterReadingId) {
      reading = await MeterReading.findById(meterReadingId);
    } else {
      reading = await MeterReading.findOne({ userId }).sort({ readingDate: -1 });
    }

    if (!reading) return NextResponse.json({ error: "No meter reading found" }, { status: 404 });

    const tariff = await Tariff.findOne({ connectionType: user.connectionType, isActive: true });
    if (!tariff) return NextResponse.json({ error: "No active tariff found" }, { status: 404 });

    const slabCharges = calculateSlabCharges(reading.unitsConsumed, tariff.slabs);
    const energyCharge = slabCharges.reduce((sum, s) => sum + s.amount, 0);
    const fixedCharge = tariff.fixedCharge;
    const subtotal = energyCharge + fixedCharge;
    const taxAmount = (subtotal * tariff.taxPercentage) / 100;
    const totalAmount = subtotal + taxAmount;

    const now = new Date();
    const dueDate = new Date(now);
    dueDate.setDate(dueDate.getDate() + tariff.dueDays);

    const billingPeriodStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const billingPeriodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const bill = await Bill.create({
      billNumber: generateId("BILL"),
      userId,
      meterReadingId: reading._id,
      billingPeriodStart,
      billingPeriodEnd,
      unitsConsumed: reading.unitsConsumed,
      previousReading: reading.previousReading,
      currentReading: reading.currentReading,
      chargeBreakdown: {
        slabCharges,
        energyCharge,
        fixedCharge,
        taxAmount,
        lateFee: 0,
        totalAmount,
      },
      totalAmount,
      dueDate,
      status: "generated",
      generatedAt: now,
    });

    await Notification.create({
      userId,
      title: "New Bill Generated",
      message: `Your electricity bill of ₹${totalAmount.toFixed(2)} for ${reading.unitsConsumed} units has been generated. Due by ${dueDate.toLocaleDateString("en-IN")}.`,
      type: "bill_generated",
      link: `/bills`,
    });

    return NextResponse.json({ bill }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
