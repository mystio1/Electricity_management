import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import Tariff from "@/models/Tariff";
import MeterReading from "@/models/MeterReading";
import Bill from "@/models/Bill";
import Payment from "@/models/Payment";
import Notification from "@/models/Notification";
import Complaint from "@/models/Complaint";
import { generateId, calculateSlabCharges } from "@/utils/helpers";

export async function POST() {
  try {
    await dbConnect();

    // Clear existing data except users (keep registered users)
    await Promise.all([
      Tariff.deleteMany({}),
      MeterReading.deleteMany({}),
      Bill.deleteMany({}),
      Payment.deleteMany({}),
      Notification.deleteMany({}),
      Complaint.deleteMany({}),
    ]);

    const hashedAdmin = await bcrypt.hash("admin123", 12);
    const hashedUser = await bcrypt.hash("user123", 12);

    // Upsert Admin (create if not exists)
    let admin = await User.findOne({ email: "admin@voltbill.com" });
    if (!admin) {
      admin = await User.create({
        consumerId: "CON-ADMIN-001",
        name: "Admin User",
        email: "admin@voltbill.com",
        phone: "9876543210",
        password: hashedAdmin,
        role: "admin",
        address: "VoltBill HQ, Sector 1",
        city: "New Delhi",
        state: "Delhi",
        pincode: "110001",
        meterNumber: "MTR-ADMIN-001",
        connectionType: "commercial",
      });
    }

    // Upsert demo consumer
    let demoConsumer = await User.findOne({ email: "user@voltbill.com" });
    if (!demoConsumer) {
      demoConsumer = await User.create({
        consumerId: "CON-USR-001",
        name: "Rahul Sharma",
        email: "user@voltbill.com",
        phone: "9876543211",
        password: hashedUser,
        role: "consumer",
        address: "42, MG Road, Sector 15",
        city: "Noida",
        state: "Uttar Pradesh",
        pincode: "201301",
        meterNumber: "MTR-USR-001",
        connectionType: "domestic",
        sanctionedLoad: 5,
      });
    }

    // Create additional demo consumers
    const demoNames = ["Priya Patel", "Amit Kumar", "Sneha Gupta", "Vikram Singh", "Neha Verma"];
    const demoCities = ["Mumbai", "Bangalore", "Chennai", "Hyderabad", "Pune"];
    const demoStates = ["Maharashtra", "Karnataka", "Tamil Nadu", "Telangana", "Maharashtra"];

    for (let i = 0; i < demoNames.length; i++) {
      const email = `user${i + 2}@voltbill.com`;
      const existing = await User.findOne({ email });
      if (!existing) {
        await User.create({
          consumerId: `CON-USR-00${i + 2}`,
          name: demoNames[i],
          email,
          phone: `98765432${12 + i}`,
          password: hashedUser,
          role: "consumer",
          address: `${(i + 1) * 10}, Sector ${i + 11}`,
          city: demoCities[i],
          state: demoStates[i],
          pincode: `${400000 + (i + 1) * 1000}`,
          meterNumber: `MTR-USR-00${i + 2}`,
          connectionType: i % 3 === 0 ? "commercial" : "domestic",
          sanctionedLoad: 3 + (i % 5),
        });
      }
    }

    // Create Tariffs
    const domesticTariff = await Tariff.create({
      name: "Domestic Tariff 2024",
      connectionType: "domestic",
      slabs: [
        { minUnits: 0, maxUnits: 100, ratePerUnit: 5 },
        { minUnits: 100, maxUnits: 300, ratePerUnit: 7 },
        { minUnits: 300, maxUnits: 9999, ratePerUnit: 10 },
      ],
      fixedCharge: 50,
      taxPercentage: 18,
      lateFeePerDay: 10,
      dueDays: 15,
      isActive: true,
    });

    const commercialTariff = await Tariff.create({
      name: "Commercial Tariff 2024",
      connectionType: "commercial",
      slabs: [
        { minUnits: 0, maxUnits: 200, ratePerUnit: 7 },
        { minUnits: 200, maxUnits: 500, ratePerUnit: 9 },
        { minUnits: 500, maxUnits: 9999, ratePerUnit: 12 },
      ],
      fixedCharge: 100,
      taxPercentage: 18,
      lateFeePerDay: 20,
      dueDays: 15,
      isActive: true,
    });

    await Tariff.create({
      name: "Industrial Tariff 2024",
      connectionType: "industrial",
      slabs: [
        { minUnits: 0, maxUnits: 500, ratePerUnit: 8 },
        { minUnits: 500, maxUnits: 1000, ratePerUnit: 11 },
        { minUnits: 1000, maxUnits: 9999, ratePerUnit: 15 },
      ],
      fixedCharge: 200,
      taxPercentage: 18,
      lateFeePerDay: 50,
      dueDays: 15,
      isActive: true,
    });

    // Get ALL consumers from DB (including manually registered ones)
    const allConsumers = await User.find({ role: "consumer", isActive: true });

    // Generate 12 months of readings, bills, and payments for EACH consumer
    for (const consumer of allConsumers) {
      const tariff = consumer.connectionType === "commercial" ? commercialTariff : domesticTariff;
      let prevReading = 5000 + Math.floor(Math.random() * 10000);

      for (let m = 12; m >= 1; m--) {
        const date = new Date();
        date.setMonth(date.getMonth() - m);
        date.setDate(1);

        const unitsConsumed = 120 + Math.floor(Math.random() * 250);
        const currentReading = prevReading + unitsConsumed;

        const reading = await MeterReading.create({
          userId: consumer._id,
          meterNumber: consumer.meterNumber,
          previousReading: prevReading,
          currentReading,
          unitsConsumed,
          readingDate: date,
          readingType: "manual",
          status: "verified",
        });

        const slabCharges = calculateSlabCharges(unitsConsumed, tariff.slabs);
        const energyCharge = slabCharges.reduce((s, c) => s + c.amount, 0);
        const fixedCharge = tariff.fixedCharge;
        const subtotal = energyCharge + fixedCharge;
        const taxAmount = (subtotal * tariff.taxPercentage) / 100;
        const totalAmount = subtotal + taxAmount;

        const dueDate = new Date(date);
        dueDate.setDate(dueDate.getDate() + tariff.dueDays);
        const billEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

        // Last 2 months unpaid, rest paid
        const isPaid = m > 2;
        const billStatus = isPaid ? "paid" : m === 1 ? "generated" : "overdue";

        const bill = await Bill.create({
          billNumber: generateId("BILL"),
          userId: consumer._id,
          meterReadingId: reading._id,
          billingPeriodStart: date,
          billingPeriodEnd: billEnd,
          unitsConsumed,
          previousReading: prevReading,
          currentReading,
          chargeBreakdown: { slabCharges, energyCharge, fixedCharge, taxAmount, lateFee: 0, totalAmount },
          totalAmount,
          dueDate,
          status: billStatus,
          paymentDate: isPaid ? new Date(dueDate.getTime() - 3 * 24 * 60 * 60 * 1000) : undefined,
          generatedAt: date,
        });

        if (isPaid) {
          await Payment.create({
            paymentId: generateId("PAY"),
            billId: bill._id,
            userId: consumer._id,
            amount: totalAmount,
            method: ["upi", "credit_card", "debit_card", "net_banking"][m % 4] as "upi" | "credit_card" | "debit_card" | "net_banking",
            status: "completed",
            transactionId: generateId("TXN"),
            paymentDate: new Date(dueDate.getTime() - 3 * 24 * 60 * 60 * 1000),
            receiptNumber: generateId("RCT"),
          });
        }

        prevReading = currentReading;
      }

      // Create notifications for each consumer
      await Notification.create([
        { userId: consumer._id, title: "Welcome to VoltBill!", message: `Your consumer ID is ${consumer.consumerId}. Meter: ${consumer.meterNumber}.`, type: "system", isRead: true },
        { userId: consumer._id, title: "New Bill Generated", message: "Your latest electricity bill has been generated. Please check the Bills section.", type: "bill_generated" },
        { userId: consumer._id, title: "Payment Reminder", message: "You have an overdue bill. Please pay before the due date to avoid late fees.", type: "due_reminder" },
        { userId: consumer._id, title: "Energy Saving Alert", message: "Your consumption increased this month. Check our Analytics page for energy saving tips!", type: "alert" },
      ]);
    }

    // Create sample complaints for demo consumer
    await Complaint.create([
      {
        ticketId: generateId("TKT"),
        userId: demoConsumer._id,
        category: "incorrect_billing",
        subject: "Bill amount seems higher than expected",
        description: "My bill for last month shows a higher amount than usual. My usage pattern hasn't changed. Please verify the reading.",
        priority: "high",
        status: "resolved",
        adminResponse: "We verified your meter reading and it was correct. The increase is due to seasonal usage changes. We recommend checking our energy saving tips in the Analytics section.",
        resolvedAt: new Date(),
      },
      {
        ticketId: generateId("TKT"),
        userId: demoConsumer._id,
        category: "voltage_fluctuation",
        subject: "Frequent voltage drops in the evening",
        description: "We are experiencing voltage drops between 6-9 PM daily. Our appliances are getting affected.",
        priority: "medium",
        status: "in_progress",
      },
    ]);

    // Create a complaint for the first manually registered consumer too
    const manualUsers = allConsumers.filter((c) => c.email !== "user@voltbill.com" && !c.email.match(/^user\d+@voltbill\.com$/));
    if (manualUsers.length > 0) {
      await Complaint.create({
        ticketId: generateId("TKT"),
        userId: manualUsers[0]._id,
        category: "meter_issue",
        subject: "Meter display not working properly",
        description: "The LCD display on my meter is flickering and sometimes goes blank. Please send a technician to check.",
        priority: "medium",
        status: "open",
      });
    }

    await Notification.create({
      userId: admin._id,
      title: "System Seeded",
      message: `VoltBill system has been initialized. ${allConsumers.length} consumers with 12 months of data each.`,
      type: "system",
    });

    return NextResponse.json({
      message: "Database seeded successfully!",
      data: {
        admin: "admin@voltbill.com / admin123",
        consumer: "user@voltbill.com / user123",
        totalConsumers: allConsumers.length,
        readingsPerConsumer: 12,
        billsPerConsumer: 12,
        tariffs: 3,
        note: "All registered consumers now have 12 months of sample data with bills and payments.",
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Seed failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
