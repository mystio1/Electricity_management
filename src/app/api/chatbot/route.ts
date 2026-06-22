import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Bill from "@/models/Bill";
import MeterReading from "@/models/MeterReading";
import Complaint from "@/models/Complaint";
import { getAuthUser } from "@/lib/auth";

const FAQ: Record<string, string> = {
  "how to pay bill": "You can pay your bill from the Bills page. Click on any unpaid bill and select your preferred payment method (UPI, Credit/Debit Card, or Net Banking).",
  "bill not generated": "Bills are generated automatically after a meter reading is submitted. Please ensure your meter reading is up to date. If the issue persists, raise a complaint.",
  "wrong reading": "If your meter reading seems incorrect, you can raise a complaint under 'Meter Issue' category. Our team will verify and correct it.",
  "power outage": "For power outage reports, please raise a complaint under 'Power Outage' category with your area details. Our team will respond promptly.",
  "change password": "Go to Profile > Settings to change your password. You'll need to enter your current password and the new password.",
  "download bill": "Go to the Bills page, click on any bill, and use the 'Download PDF' button to get your bill in PDF format.",
  "payment failed": "If your payment failed, the amount will be refunded within 3-5 business days. You can try paying again with a different method.",
  "tariff rates": "Tariff rates depend on your connection type. Domestic: ₹5-10/unit (slab-based), Commercial: ₹7-12/unit, Industrial: ₹8-15/unit.",
  "new connection": "For a new connection, please raise a complaint under 'New Connection' category with your requirements and address details.",
  "due date": "Bill due dates are typically 15 days from the bill generation date. Late fees of ₹10/day apply after the due date.",
};

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const { message } = await req.json();
    const lowerMsg = message.toLowerCase().trim();

    // Check for bill-related queries
    if (lowerMsg.includes("my bill") || lowerMsg.includes("latest bill") || lowerMsg.includes("current bill")) {
      const bill = await Bill.findOne({ userId: authUser.userId }).sort({ createdAt: -1 });
      if (bill) {
        return NextResponse.json({
          reply: `Your latest bill (${bill.billNumber}) is ₹${bill.totalAmount.toFixed(2)} for ${bill.unitsConsumed} units. Status: ${bill.status}. Due date: ${new Date(bill.dueDate).toLocaleDateString("en-IN")}.`,
          type: "bill_info",
        });
      }
      return NextResponse.json({ reply: "No bills found. Your bill will be generated after a meter reading is submitted.", type: "info" });
    }

    // Check for usage queries
    if (lowerMsg.includes("usage") || lowerMsg.includes("consumption") || lowerMsg.includes("units")) {
      const reading = await MeterReading.findOne({ userId: authUser.userId }).sort({ readingDate: -1 });
      if (reading) {
        return NextResponse.json({
          reply: `Your latest meter reading: ${reading.currentReading} (Previous: ${reading.previousReading}). Units consumed: ${reading.unitsConsumed}. Date: ${new Date(reading.readingDate).toLocaleDateString("en-IN")}.`,
          type: "usage_info",
        });
      }
      return NextResponse.json({ reply: "No meter readings found yet. Submit a reading from the Meters page.", type: "info" });
    }

    // Check for complaint status
    if (lowerMsg.includes("complaint") || lowerMsg.includes("ticket") || lowerMsg.includes("issue")) {
      const complaints = await Complaint.find({ userId: authUser.userId }).sort({ createdAt: -1 }).limit(3);
      if (complaints.length > 0) {
        const list = complaints.map((c) => `• ${c.ticketId}: ${c.subject} — ${c.status}`).join("\n");
        return NextResponse.json({ reply: `Your recent complaints:\n${list}`, type: "complaint_info" });
      }
      return NextResponse.json({ reply: "No complaints found. You can raise a new one from the Complaints page.", type: "info" });
    }

    // FAQ matching
    for (const [key, answer] of Object.entries(FAQ)) {
      if (lowerMsg.includes(key) || key.split(" ").every((w) => lowerMsg.includes(w))) {
        return NextResponse.json({ reply: answer, type: "faq" });
      }
    }

    // Greeting
    if (lowerMsg.match(/^(hi|hello|hey|good morning|good evening|namaste)/)) {
      return NextResponse.json({
        reply: "Hello! I'm VoltBot, your electricity assistant. I can help you with:\n• Bill inquiries\n• Usage information\n• Complaint status\n• Payment help\n• Tariff rates\n\nWhat would you like to know?",
        type: "greeting",
      });
    }

    // Default
    return NextResponse.json({
      reply: "I'm not sure about that. Here are things I can help with:\n• Check your latest bill\n• View usage/consumption details\n• Track complaint status\n• Payment methods and issues\n• Tariff rate information\n• How to download bills\n\nTry asking about any of these topics!",
      type: "default",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
