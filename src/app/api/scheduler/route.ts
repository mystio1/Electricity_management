import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import MeterReading from "@/models/MeterReading";
import Bill from "@/models/Bill";
import Tariff from "@/models/Tariff";
import Notification from "@/models/Notification";
import { getAuthUser, requireRole } from "@/lib/auth";
import { generateId, calculateSlabCharges } from "@/utils/helpers";

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!requireRole(authUser, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await dbConnect();
    const consumers = await User.find({ role: "consumer", isActive: true });

    let generated = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const consumer of consumers) {
      try {
        // Get all meter reading IDs that already have bills
        const billedReadingIds = await Bill.distinct("meterReadingId", { userId: consumer._id });

        // Find the latest meter reading that hasn't been billed yet
        const unbilledReading = await MeterReading.findOne({
          userId: consumer._id,
          _id: { $nin: billedReadingIds },
          status: { $in: ["verified", "pending"] },
        }).sort({ readingDate: -1 });

        if (!unbilledReading) {
          skipped++;
          continue;
        }

        const tariff = await Tariff.findOne({ connectionType: consumer.connectionType, isActive: true });
        if (!tariff) {
          errors.push(`No tariff for ${consumer.consumerId}`);
          continue;
        }

        const slabCharges = calculateSlabCharges(unbilledReading.unitsConsumed, tariff.slabs);
        const energyCharge = slabCharges.reduce((s, c) => s + c.amount, 0);
        const fixedCharge = tariff.fixedCharge;
        const subtotal = energyCharge + fixedCharge;
        const taxAmount = (subtotal * tariff.taxPercentage) / 100;
        const totalAmount = subtotal + taxAmount;

        // Billing period based on the reading date
        const readingDate = new Date(unbilledReading.readingDate);
        const billingStart = new Date(readingDate.getFullYear(), readingDate.getMonth(), 1);
        const billingEnd = new Date(readingDate.getFullYear(), readingDate.getMonth() + 1, 0);

        const dueDate = new Date(billingEnd);
        dueDate.setDate(dueDate.getDate() + tariff.dueDays);

        await Bill.create({
          billNumber: generateId("BILL"),
          userId: consumer._id,
          meterReadingId: unbilledReading._id,
          billingPeriodStart: billingStart,
          billingPeriodEnd: billingEnd,
          unitsConsumed: unbilledReading.unitsConsumed,
          previousReading: unbilledReading.previousReading,
          currentReading: unbilledReading.currentReading,
          chargeBreakdown: { slabCharges, energyCharge, fixedCharge, taxAmount, lateFee: 0, totalAmount },
          totalAmount,
          dueDate,
          status: "generated",
        });

        await Notification.create({
          userId: consumer._id,
          title: "Monthly Bill Generated",
          message: `Your electricity bill of ₹${totalAmount.toFixed(2)} has been generated. Due by ${dueDate.toLocaleDateString("en-IN")}.`,
          type: "bill_generated",
        });

        generated++;
      } catch (err) {
        errors.push(`Error for ${consumer.consumerId}: ${err instanceof Error ? err.message : "Unknown"}`);
      }
    }

    return NextResponse.json({
      message: `Billing complete. Generated: ${generated}, Skipped: ${skipped}`,
      generated,
      skipped,
      errors,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
