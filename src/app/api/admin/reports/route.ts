import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Bill from "@/models/Bill";
import Payment from "@/models/Payment";
import MeterReading from "@/models/MeterReading";
import User from "@/models/User";
import { getAuthUser, requireRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!requireRole(authUser, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await dbConnect();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "revenue";

    const now = new Date();
    const yearAgo = new Date(now.getFullYear() - 1, now.getMonth(), 1);

    if (type === "revenue") {
      const data = await Payment.aggregate([
        { $match: { status: "completed", paymentDate: { $gte: yearAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$paymentDate" } },
            revenue: { $sum: "$amount" },
            transactions: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);
      return NextResponse.json({ report: data, type: "revenue" });
    }

    if (type === "unpaid") {
      const unpaidBills = await Bill.find({ status: { $in: ["generated", "overdue"] } })
        .populate("userId", "name consumerId email phone")
        .sort({ dueDate: 1 });
      return NextResponse.json({ report: unpaidBills, type: "unpaid" });
    }

    if (type === "consumption") {
      const data = await MeterReading.aggregate([
        { $match: { readingDate: { $gte: yearAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$readingDate" } },
            totalUnits: { $sum: "$unitsConsumed" },
            avgUnits: { $avg: "$unitsConsumed" },
            maxUnits: { $max: "$unitsConsumed" },
            readings: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);
      return NextResponse.json({ report: data, type: "consumption" });
    }

    if (type === "connection") {
      const data = await User.aggregate([
        { $match: { role: "consumer" } },
        { $group: { _id: "$connectionType", count: { $sum: 1 } } },
      ]);
      return NextResponse.json({ report: data, type: "connection" });
    }

    return NextResponse.json({ error: "Invalid report type" }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
