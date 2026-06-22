import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import Bill from "@/models/Bill";
import Payment from "@/models/Payment";
import Complaint from "@/models/Complaint";
import MeterReading from "@/models/MeterReading";
import { getAuthUser, requireRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!requireRole(authUser, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await dbConnect();

    const [
      totalConsumers,
      activeConsumers,
      totalBills,
      paidBills,
      overdueBills,
      pendingBills,
      totalPayments,
      openComplaints,
      totalReadings,
    ] = await Promise.all([
      User.countDocuments({ role: "consumer" }),
      User.countDocuments({ role: "consumer", isActive: true }),
      Bill.countDocuments(),
      Bill.countDocuments({ status: "paid" }),
      Bill.countDocuments({ status: "overdue" }),
      Bill.countDocuments({ status: "generated" }),
      Payment.aggregate([{ $match: { status: "completed" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
      Complaint.countDocuments({ status: { $in: ["open", "in_progress"] } }),
      MeterReading.countDocuments(),
    ]);

    const totalRevenue = totalPayments.length > 0 ? totalPayments[0].total : 0;

    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const monthlyRevenue = await Payment.aggregate([
      {
        $match: {
          status: "completed",
          paymentDate: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$paymentDate" } },
          revenue: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const monthlyConsumption = await MeterReading.aggregate([
      {
        $match: { readingDate: { $gte: sixMonthsAgo } },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$readingDate" } },
          totalUnits: { $sum: "$unitsConsumed" },
          avgUnits: { $avg: "$unitsConsumed" },
          readings: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return NextResponse.json({
      stats: {
        totalConsumers,
        activeConsumers,
        totalBills,
        paidBills,
        overdueBills,
        pendingBills,
        totalRevenue,
        openComplaints,
        totalReadings,
        collectionRate: totalBills > 0 ? ((paidBills / totalBills) * 100).toFixed(1) : 0,
      },
      monthlyRevenue,
      monthlyConsumption,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
