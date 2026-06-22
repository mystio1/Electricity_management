import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Payment from "@/models/Payment";
import Bill from "@/models/Bill";
import Notification from "@/models/Notification";
import { getAuthUser } from "@/lib/auth";
import { generateId } from "@/utils/helpers";

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "12");

    const query = authUser.role === "admin" ? {} : { userId: authUser.userId };
    const total = await Payment.countDocuments(query);
    const payments = await Payment.find(query)
      .populate("billId", "billNumber totalAmount billingPeriodStart billingPeriodEnd")
      .populate("userId", "name consumerId email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return NextResponse.json({ payments, total, page, pages: Math.ceil(total / limit) });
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
    const { billId, method } = await req.json();

    const bill = await Bill.findById(billId);
    if (!bill) return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    if (bill.status === "paid") return NextResponse.json({ error: "Bill already paid" }, { status: 400 });

    const payment = await Payment.create({
      paymentId: generateId("PAY"),
      billId: bill._id,
      userId: authUser.userId,
      amount: bill.totalAmount,
      method: method || "upi",
      status: "completed",
      transactionId: generateId("TXN"),
      paymentDate: new Date(),
      receiptNumber: generateId("RCT"),
    });

    bill.status = "paid";
    bill.paymentDate = new Date();
    await bill.save();

    await Notification.create({
      userId: authUser.userId,
      title: "Payment Successful!",
      message: `Payment of ₹${bill.totalAmount.toFixed(2)} for bill ${bill.billNumber} completed successfully.`,
      type: "payment_success",
      link: `/payments`,
    });

    return NextResponse.json({ payment }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
