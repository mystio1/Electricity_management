import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Complaint from "@/models/Complaint";
import Notification from "@/models/Notification";
import { getAuthUser } from "@/lib/auth";
import { generateId } from "@/utils/helpers";

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const query = authUser.role === "admin" ? {} : { userId: authUser.userId };
    const complaints = await Complaint.find(query)
      .populate("userId", "name consumerId email phone")
      .sort({ createdAt: -1 });

    return NextResponse.json({ complaints });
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
    const { category, subject, description, priority } = await req.json();

    const complaint = await Complaint.create({
      ticketId: generateId("TKT"),
      userId: authUser.userId,
      category,
      subject,
      description,
      priority: priority || "medium",
    });

    await Notification.create({
      userId: authUser.userId,
      title: "Complaint Registered",
      message: `Your complaint (${complaint.ticketId}) has been registered. We'll get back to you soon.`,
      type: "complaint_update",
      link: `/complaints`,
    });

    return NextResponse.json({ complaint }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
