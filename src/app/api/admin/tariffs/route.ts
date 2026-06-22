import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Tariff from "@/models/Tariff";
import { getAuthUser, requireRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const tariffs = await Tariff.find().sort({ createdAt: -1 });
    return NextResponse.json({ tariffs });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!requireRole(authUser, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await dbConnect();
    const body = await req.json();

    if (body.isActive) {
      await Tariff.updateMany({ connectionType: body.connectionType }, { isActive: false });
    }

    const tariff = await Tariff.create(body);
    return NextResponse.json({ tariff }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
