import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import MeterReading from "@/models/MeterReading";
import User from "@/models/User";
import { getAuthUser, requireRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "12");
    const userId = searchParams.get("userId");

    let query: Record<string, unknown>;
    if (authUser.role === "admin") {
      query = userId ? { userId } : {};
    } else {
      query = { userId: authUser.userId };
    }

    const total = await MeterReading.countDocuments(query);
    const readings = await MeterReading.find(query)
      .populate("userId", "name consumerId meterNumber")
      .sort({ readingDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return NextResponse.json({ readings, total, page, pages: Math.ceil(total / limit) });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Only admin/operator can add meter readings
    if (!requireRole(authUser, ["admin", "operator"])) {
      return NextResponse.json({ error: "Only admin or operator can record meter readings" }, { status: 403 });
    }

    await dbConnect();
    const body = await req.json();

    // Admin specifies which consumer the reading is for
    const targetUserId = body.userId;
    if (!targetUserId) {
      return NextResponse.json({ error: "Consumer ID is required" }, { status: 400 });
    }

    const user = await User.findById(targetUserId);
    if (!user) return NextResponse.json({ error: "Consumer not found" }, { status: 404 });

    const lastReading = await MeterReading.findOne({ userId: targetUserId }).sort({ readingDate: -1 });
    const previousReading = lastReading ? lastReading.currentReading : 0;

    if (body.currentReading < previousReading) {
      return NextResponse.json({ error: `Current reading (${body.currentReading}) cannot be less than previous reading (${previousReading})` }, { status: 400 });
    }

    const reading = await MeterReading.create({
      userId: targetUserId,
      meterNumber: user.meterNumber,
      previousReading,
      currentReading: body.currentReading,
      unitsConsumed: body.currentReading - previousReading,
      readingDate: body.readingDate || new Date(),
      readingType: body.readingType || "manual",
      status: "verified",
      notes: body.notes,
    });

    return NextResponse.json({ reading }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
