import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import MeterReading from "@/models/MeterReading";
import Bill from "@/models/Bill";
import { getAuthUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const userId = authUser.userId;

    const readings = await MeterReading.find({ userId }).sort({ readingDate: 1 }).limit(24);
    const bills = await Bill.find({ userId }).sort({ createdAt: 1 }).limit(24);

    const monthlyUsage = readings.map((r) => ({
      month: new Date(r.readingDate).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
      units: r.unitsConsumed,
      date: r.readingDate,
    }));

    const monthlyBills = bills.map((b) => ({
      month: new Date(b.billingPeriodStart).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
      amount: b.totalAmount,
      units: b.unitsConsumed,
      status: b.status,
    }));

    // Usage prediction (simple linear regression)
    let predictedNextUnits = 0;
    let predictedNextBill = 0;
    if (readings.length >= 3) {
      const lastThree = readings.slice(-3);
      const avgUnits = lastThree.reduce((s, r) => s + r.unitsConsumed, 0) / 3;
      const trend = (lastThree[2].unitsConsumed - lastThree[0].unitsConsumed) / 2;
      predictedNextUnits = Math.max(0, Math.round(avgUnits + trend));
    }
    if (bills.length >= 3) {
      const lastThree = bills.slice(-3);
      const avgBill = lastThree.reduce((s, b) => s + b.totalAmount, 0) / 3;
      const trend = (lastThree[2].totalAmount - lastThree[0].totalAmount) / 2;
      predictedNextBill = Math.max(0, Math.round(avgBill + trend));
    }

    // Peak usage detection
    const peakUsage = readings.length > 0
      ? readings.reduce((max, r) => (r.unitsConsumed > max.unitsConsumed ? r : max), readings[0])
      : null;

    // Anomaly detection (usage > 1.5x average)
    const avgUsage = readings.length > 0
      ? readings.reduce((s, r) => s + r.unitsConsumed, 0) / readings.length
      : 0;
    const anomalies = readings
      .filter((r) => r.unitsConsumed > avgUsage * 1.5)
      .map((r) => ({
        date: r.readingDate,
        units: r.unitsConsumed,
        avgUnits: Math.round(avgUsage),
        deviation: Math.round(((r.unitsConsumed - avgUsage) / avgUsage) * 100),
      }));

    // Savings suggestions
    const totalUnits = readings.reduce((s, r) => s + r.unitsConsumed, 0);
    const savingsTips = [];
    if (avgUsage > 300) savingsTips.push("Consider switching to LED lighting to reduce consumption by up to 75%");
    if (avgUsage > 500) savingsTips.push("Upgrade to 5-star rated appliances for significant savings");
    if (anomalies.length > 0) savingsTips.push("Unusual consumption detected — check for faulty appliances or wiring");
    if (avgUsage > 200) savingsTips.push("Use solar water heaters to reduce electric geyser usage");
    savingsTips.push("Use smart power strips to eliminate standby power consumption");
    savingsTips.push("Set AC temperature to 24°C for optimal efficiency");

    return NextResponse.json({
      monthlyUsage,
      monthlyBills,
      prediction: { units: predictedNextUnits, bill: predictedNextBill },
      peakUsage: peakUsage
        ? { date: peakUsage.readingDate, units: peakUsage.unitsConsumed }
        : null,
      anomalies,
      averageUsage: Math.round(avgUsage),
      totalUnits,
      savingsTips,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
