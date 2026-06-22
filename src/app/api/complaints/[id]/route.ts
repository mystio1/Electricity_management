import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Complaint from "@/models/Complaint";
import Notification from "@/models/Notification";
import { getAuthUser } from "@/lib/auth";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const { id } = await params;
    const body = await req.json();

    const complaint = await Complaint.findById(id);
    if (!complaint) return NextResponse.json({ error: "Complaint not found" }, { status: 404 });

    if (body.status) complaint.status = body.status;
    if (body.adminResponse) complaint.adminResponse = body.adminResponse;
    if (body.status === "resolved") complaint.resolvedAt = new Date();

    await complaint.save();

    await Notification.create({
      userId: complaint.userId,
      title: "Complaint Updated",
      message: `Your complaint (${complaint.ticketId}) status has been updated to: ${complaint.status}.`,
      type: "complaint_update",
      link: `/complaints`,
    });

    return NextResponse.json({ complaint });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
